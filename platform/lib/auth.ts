import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { captcha, emailOTP } from 'better-auth/plugins'
import { Resend } from 'resend'
import { pool } from '@/lib/db'
import { getLocale } from '@/lib/i18n/server'

const env = process.env

// Extra origins (such as the Railway domain) go in BETTER_AUTH_TRUSTED_ORIGINS.
const baseURL =
  env.BETTER_AUTH_URL ||
  (env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : 'http://localhost:3000')

/** Accounts with these emails become admins when they are created. */
const adminEmails = new Set(
  (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
)

const google =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        overrideUserInfoOnSignIn: true,
      }
    : undefined

const resend = env.RESEND_API_KEY && env.RESEND_FROM ? new Resend(env.RESEND_API_KEY) : undefined

/** Cloudflare Turnstile guards the code email. Without both keys, codes are sent unchecked. */
const turnstile =
  env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY
    ? { siteKey: env.TURNSTILE_SITE_KEY, secretKey: env.TURNSTILE_SECRET_KEY }
    : undefined

/** What the login page offers and needs. */
export const authProviders = {
  email: !!resend || env.NODE_ENV === 'development',
  google: !!google,
  turnstileSiteKey: turnstile?.siteKey,
}

async function sendOTP(email: string, otp: string) {
  if (!resend) {
    // Local development without Resend: read the code from the server log.
    console.info(`[auth] sign-in code for ${email}: ${otp}`)
    return
  }
  let locale = 'zh'
  try {
    locale = await getLocale()
  } catch {
    // Outside a Next request context (for example in local scripts), use the default language.
  }
  const english = locale === 'en'
  const { error } = await resend.emails.send({
    from: env.RESEND_FROM!,
    to: email,
    subject: english ? `Arena sign-in code ${otp}` : `Arena 登录验证码 ${otp}`,
    text: english
      ? `Your Arena sign-in code is ${otp}. It is valid for 5 minutes. Do not forward it. If this was not you, ignore this email.`
      : `你的 Arena 登录验证码为 ${otp}，5 分钟内有效。请勿转发。如非本人操作，请忽略本邮件。`,
  })
  if (error) {
    console.error('[auth] email delivery failed', error)
    throw APIError.fromStatus('BAD_GATEWAY', { message: 'Email delivery failed' })
  }
}

// Single replica: reject resends for 60 s before Better Auth rotates the code.
const coolingDown = new Set<string>()

/** Keep Google profile sync from rebinding the local sign-in email or erasing a name Google omits. */
export function sanitizeGoogleProfileUpdate(
  updated: Record<string, unknown>,
  context: { path?: string; params?: { id?: string } } | null,
) {
  if (context?.path !== '/callback/:id' || context.params?.id !== 'google') return undefined

  const data: Record<string, unknown> = {}
  if ('email' in updated) {
    data.email = undefined
    data.emailVerified = undefined
  }
  if (typeof updated.name === 'string') {
    const name = updated.name.trim()
    data.name = name || undefined
  }
  return Object.keys(data).length ? { data } : undefined
}

export const auth = betterAuth({
  appName: 'Arena',
  database: pool,
  baseURL,
  advanced: {
    ipAddress: { ipAddressHeaders: ['x-real-ip'] },
  },
  rateLimit: {
    enabled: env.NODE_ENV === 'production',
    storage: 'database',
    customRules: {
      // Counts per IP until an hour passes without a send, so switching email addresses doesn't help.
      '/email-otp/send-verification-otp': { window: 3600, max: 20 },
      '/sign-in/email-otp': { window: 60, max: 10 },
    },
  },
  socialProviders: google ? { google } : {},
  plugins: [
    ...(turnstile
      ? [
          captcha({
            provider: 'cloudflare-turnstile',
            secretKey: turnstile.secretKey,
            endpoints: ['/email-otp/send-verification-otp'],
          }),
        ]
      : []),
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 3,
      storeOTP: 'hashed',
      sendVerificationOTP: ({ email, otp }) => sendOTP(email, otp),
    }),
  ],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/email-otp/send-verification-otp') return
      const { email, type } = ctx.body ?? {}
      if (type !== 'sign-in' || typeof email !== 'string' || email.length > 254) {
        throw APIError.fromStatus('BAD_REQUEST')
      }
      const key = email.toLowerCase()
      if (coolingDown.has(key)) throw APIError.fromStatus('TOO_MANY_REQUESTS')
      coolingDown.add(key)
      setTimeout(() => coolingDown.delete(key), 60_000).unref()
    }),
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'user',
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (created) => ({
          data: {
            ...created,
            name: created.name?.trim() || created.email.split('@')[0],
            role: adminEmails.has(created.email.toLowerCase()) ? 'admin' : 'user',
          },
        }),
      },
      update: {
        before: async (updated, context) => sanitizeGoogleProfileUpdate(updated, context),
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
})
