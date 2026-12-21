'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { authClient, signIn } from '@/lib/auth-client'
import { Input } from '@/components/ui/input'
import { Field, LedgerButton } from '@/components/form-bits'

const RESEND_SECONDS = 60

function failure(status: number | undefined, verifying: boolean) {
  if (status === 429) return '请求过于频繁，请稍后再试。'
  if (verifying) return '验证码错误或已过期。连续错误 3 次后需重新获取。'
  return '验证码发送失败，请检查邮箱地址后重试。'
}

export function AuthForm({
  next,
  providers,
  googleError,
}: {
  next: string
  providers: { email: boolean; google: boolean }
  googleError: boolean
}) {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [error, setError] = useState(googleError ? 'Google 登录未完成，请重试。' : '')
  const [resendAt, setResendAt] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [pending, startTransition] = useTransition()
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000))

  useEffect(() => {
    if (!wait) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [wait])

  function sendCode(address: string) {
    setError('')
    startTransition(async () => {
      const res = await authClient.emailOtp.sendVerificationOtp({ email: address, type: 'sign-in' })
      if (res.error) {
        setError(failure(res.error.status, false))
        return
      }
      setEmail(address)
      setResendAt(Date.now() + RESEND_SECONDS * 1000)
      setNow(Date.now())
      setStep('code')
    })
  }

  if (!providers.email && !providers.google) {
    return (
      <p role="alert" className="border-l-2 border-destructive bg-surface px-3 py-2 text-[13px] text-destructive">
        登录暂未开放：服务端还没有配置邮箱验证码或 Google 登录。
      </p>
    )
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
          <Field label="邮箱" htmlFor="email" hint="首次登录会自动创建账户。">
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
          <LedgerButton type="submit" variant="solid" disabled={pending} className="h-10 text-[13.5px]">
            {pending ? '请稍候…' : '获取验证码'}
          </LedgerButton>
        </form>
      )}

      {providers.email && step === 'code' && (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            const otp = String(new FormData(e.currentTarget).get('otp') ?? '').trim()
            setError('')
            startTransition(async () => {
              const res = await signIn.emailOtp({ email, otp })
              if (res.error) {
                setError(failure(res.error.status, true))
                return
              }
              router.push(next)
              router.refresh()
            })
          }}
        >
          <p className="text-[13px] leading-relaxed text-text-muted">
            验证码已发送至 <span className="font-medium text-text">{email}</span>，5 分钟内有效。
          </p>
          <Field label="六位验证码" htmlFor="otp">
            <Input
              id="otp"
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              autoFocus
              required
              className="font-mono tracking-[0.3em]"
            />
          </Field>
          <LedgerButton type="submit" variant="solid" disabled={pending} className="h-10 text-[13.5px]">
            {pending ? '请稍候…' : '验证并登录'}
          </LedgerButton>
          <div className="flex items-center justify-between">
            <LedgerButton type="button" variant="ghost" disabled={pending} onClick={() => setStep('email')}>
              更换邮箱
            </LedgerButton>
            <LedgerButton type="button" variant="ghost" disabled={pending || wait > 0} onClick={() => sendCode(email)}>
              {wait > 0 ? `${wait} 秒后重发` : '重新发送'}
            </LedgerButton>
          </div>
        </form>
      )}

      {providers.google && step === 'email' && (
        <>
          {providers.email && (
            <div className="flex items-center gap-3 text-text-dim" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span className="font-mono text-[11px] uppercase tracking-[0.12em]">or</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
          <LedgerButton
            type="button"
            variant="outline"
            disabled={pending}
            className="h-10 text-[13.5px]"
            onClick={() => {
              setError('')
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
            使用 Google 登录
          </LedgerButton>
        </>
      )}

      {error && (
        <p role="alert" className="border-l-2 border-destructive bg-surface px-3 py-2 text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
