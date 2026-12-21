import { auth } from '@/lib/auth'
import { toNextJsHandler } from 'better-auth/next-js'

const handler = toNextJsHandler(auth)

// Expose only the sign-in flows the site uses; other plugin endpoints
// (password reset, email change, OTP checks) stay unreachable.
const allowed = new Set([
  'get-session',
  'sign-out',
  'error',
  'sign-in/social',
  'callback/google',
  'email-otp/send-verification-otp',
  'sign-in/email-otp',
])

function guard(method: (request: Request) => Promise<Response>) {
  return (request: Request) => {
    const path = new URL(request.url).pathname.replace(/^\/api\/auth\//, '')
    return allowed.has(path) ? method(request) : new Response('Not Found', { status: 404 })
  }
}

export const GET = guard(handler.GET)
export const POST = guard(handler.POST)
