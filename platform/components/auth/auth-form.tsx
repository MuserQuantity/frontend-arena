'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { authClient, signIn } from '@/lib/auth-client'
import { getTurnstileToken, loadTurnstile } from '@/lib/turnstile'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { ErrorNote, Field, LedgerButton } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'

const RESEND_SECONDS = 60
const CODE_LENGTH = 6

type AuthErrorKey = 'google' | 'challenge' | 'rateLimited' | 'otp' | 'send'

/** One real input under six drawn boxes, so paste, autofill and backspace stay native. */
function CodeInput({ id, name }: { id: string; name: string }) {
  const [code, setCode] = useState('')
  const [selected, setSelected] = useState(false)
  const active = Math.min(code.length, CODE_LENGTH - 1)
  return (
    <div className="group/code relative">
      <div aria-hidden="true" className="grid grid-cols-6 gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <span
            key={i}
            className={cn(
              'control grid h-14 place-items-center rounded-xl px-0 font-mono text-[22px]! font-medium',
              (selected || i === active) &&
                'group-focus-within/code:border-brand group-focus-within/code:shadow-[0_0_0_4px_color-mix(in_oklab,var(--brand)_16%,transparent)]',
            )}
          >
            {code[i] ? (
              <span key={code[i]} className="animate-[enter-from_0.35s_var(--spring)] [--from:scale(0.5)]">
                {code[i]}
              </span>
            ) : (
              i === active && (
                <span className="hidden h-6 w-0.5 animate-[caret-blink_1.1s_step-end_infinite] rounded-full bg-brand group-focus-within/code:block" />
              )
            )}
          </span>
        ))}
      </div>
      <input
        id={id}
        name={name}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        // The boxes can draw a caret at the end or a selection of every digit, so allow only those two.
        onSelect={({ currentTarget: input }) => {
          const range = input.selectionStart !== input.selectionEnd
          input.setSelectionRange(range ? 0 : CODE_LENGTH, CODE_LENGTH)
          setSelected(range)
        }}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        autoFocus
        required
        className="absolute inset-0 size-full cursor-text opacity-0"
      />
    </div>
  )
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4!">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  )
}

export function AuthForm({
  next,
  providers,
  googleError,
}: {
  next: string
  providers: { email: boolean; google: boolean; turnstileSiteKey?: string }
  googleError: boolean
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<AuthErrorKey | null>(googleError ? 'google' : null)
  const [resendAt, setResendAt] = useState(0)
  // A new key empties the code boxes and focuses the first one.
  const [codeKey, setCodeKey] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [pending, startTransition] = useTransition()
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000))
  const siteKey = providers.turnstileSiteKey
  const challengeRef = useRef<HTMLDivElement>(null)
  // Turnstile stays invisible unless it wants the visitor to act.
  const [challenging, setChallenging] = useState(false)

  function failure(status: number | undefined, verifying: boolean): AuthErrorKey {
    if (status === 429) return 'rateLimited'
    if (status === 403 && !verifying) return 'challenge'
    if (verifying) return 'otp'
    return 'send'
  }

  function errorText(key: AuthErrorKey) {
    if (key === 'google') return t('Google 登录未完成，请重试。')
    if (key === 'challenge') return t('人机验证未完成，请检查网络或关闭广告拦截后重试。')
    if (key === 'rateLimited') return t('请求过于频繁，请稍后再试。')
    if (key === 'otp') return t('验证码错误或已过期。连续错误 3 次后需重新获取。')
    return t('验证码发送失败，请检查邮箱地址后重试。')
  }

  useEffect(() => {
    // Fetch the script early; sending a code reports a failure and retries.
    if (siteKey) loadTurnstile().catch(() => {})
  }, [siteKey])

  useEffect(() => {
    if (!wait) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [wait])

  function sendCode(address: string) {
    setError(null)
    startTransition(async () => {
      const headers: Record<string, string> = {}
      if (siteKey && challengeRef.current) {
        try {
          headers['x-captcha-response'] = await getTurnstileToken(challengeRef.current, siteKey, () => setChallenging(true))
        } catch {
          setError('challenge')
          return
        } finally {
          setChallenging(false)
        }
      }
      const res = await authClient.emailOtp.sendVerificationOtp({
        email: address,
        type: 'sign-in',
        fetchOptions: { headers },
      })
      if (res.error) {
        setError(failure(res.error.status, false))
        return
      }
      setEmail(address)
      setResendAt(Date.now() + RESEND_SECONDS * 1000)
      setNow(Date.now())
      setCodeKey((key) => key + 1)
      setStep('code')
    })
  }

  if (!providers.email && !providers.google) {
    return <ErrorNote role="alert">{t('登录暂未开放：服务端还没有配置邮箱验证码或 Google 登录。')}</ErrorNote>
  }

  return (
    <div className="flex flex-col gap-5">
      {providers.email && step === 'email' && (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            const address = String(new FormData(e.currentTarget).get('email') ?? '').trim()
            if (wait && address.toLowerCase() === email.toLowerCase()) {
              setStep('code')
              return
            }
            sendCode(address)
          }}
        >
          <Field label={t('邮箱')} htmlFor="email" hint={t('首次登录会自动创建账户。')}>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              defaultValue={email}
              placeholder="name@example.com"
              required
            />
          </Field>
          <LedgerButton type="submit" variant="solid" disabled={pending} className="h-11 text-[14px]">
            {pending && <LoaderCircle className="animate-spin" />}
            {challenging ? t('请完成下方验证') : pending ? t('请稍候…') : t('获取验证码')}
          </LedgerButton>
        </form>
      )}

      {providers.email && step === 'code' && (
        <form
          className="page-turn flex flex-col gap-5 [--from:translateX(24px)]"
          onSubmit={(e) => {
            e.preventDefault()
            const otp = String(new FormData(e.currentTarget).get('otp') ?? '').trim()
            setError(null)
            startTransition(async () => {
              const res = await signIn.emailOtp({ email, otp })
              if (res.error) {
                setError(failure(res.error.status, true))
                setCodeKey((key) => key + 1)
                return
              }
              router.push(next)
              router.refresh()
            })
          }}
        >
          <p className="text-[13px] leading-relaxed text-balance text-text-muted">
            {t('验证码已发送至 {email}，5 分钟内有效。', { email })}
          </p>
          <Field label={t('六位验证码')} htmlFor="otp">
            <CodeInput key={codeKey} id="otp" name="otp" />
          </Field>
          <LedgerButton type="submit" variant="solid" disabled={pending} className="h-11 text-[14px]">
            {pending && <LoaderCircle className="animate-spin" />}
            {pending ? t('请稍候…') : t('验证并登录')}
          </LedgerButton>
          <div className="-mx-2 -mb-2 flex items-center justify-between">
            <LedgerButton type="button" variant="ghost" disabled={pending} onClick={() => setStep('email')}>
              {t('更换邮箱')}
            </LedgerButton>
            <LedgerButton type="button" variant="ghost" disabled={pending || wait > 0} onClick={() => sendCode(email)}>
              {wait > 0 ? t('{seconds} 秒后重发', { seconds: wait }) : t('重新发送')}
            </LedgerButton>
          </div>
        </form>
      )}

      {siteKey && <div ref={challengeRef} className={cn(!challenging && '-mt-5')} />}

      {providers.google && step === 'email' && (
        <>
          {providers.email && (
            <div className="flex items-center gap-3 text-text-dim" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span className="text-[12px]">{t('或')}</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
          <LedgerButton
            type="button"
            variant="outline"
            disabled={pending}
            className="h-11 gap-2.5 text-[14px]"
            onClick={() => {
              setError(null)
              startTransition(async () => {
                const res = await signIn.social({
                  provider: 'google',
                  callbackURL: next,
                  errorCallbackURL: `/sign-in?error=google&next=${encodeURIComponent(next)}`,
                })
                if (res.error) setError(failure(res.error.status, false))
              })
            }}
          >
            <GoogleLogo />
            {t('使用 Google 登录')}
          </LedgerButton>
        </>
      )}

      {error && (
        <ErrorNote role="alert" key={error}>
          {errorText(error)}
        </ErrorNote>
      )}
    </div>
  )
}
