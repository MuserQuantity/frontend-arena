'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signIn, signUp } from '@/lib/auth-client'
import { Input } from '@/components/ui/input'
import { Field, LedgerButton } from '@/components/form-bits'

export function AuthForm({ mode, next }: { mode: 'sign-in' | 'sign-up'; next: string }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const isSignUp = mode === 'sign-up'

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        const email = String(fd.get('email') ?? '').trim()
        const password = String(fd.get('password') ?? '')
        const name = String(fd.get('name') ?? '').trim()
        setError('')
        startTransition(async () => {
          const res = isSignUp
            ? await signUp.email({ email, password, name: name || email.split('@')[0] })
            : await signIn.email({ email, password })
          if (res.error) {
            setError(isSignUp ? '注册失败，请检查信息或更换邮箱后重试' : '邮箱或密码不正确')
            return
          }
          router.push(next)
          router.refresh()
        })
      }}
    >
      {isSignUp && (
        <Field label="昵称" htmlFor="name">
          <Input id="name" name="name" autoComplete="nickname" maxLength={40} placeholder="在平台上显示的名字" />
        </Field>
      )}
      <Field label="邮箱" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="密码" htmlFor="password" hint={isSignUp ? '至少 8 位' : undefined}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          minLength={8}
          required
        />
      </Field>
      {error && (
        <p role="alert" className="border-l-2 border-destructive bg-surface px-3 py-2 text-[13px] text-destructive">
          {error}
        </p>
      )}
      <LedgerButton type="submit" variant="solid" disabled={pending} className="h-10 text-[13.5px]">
        {pending ? '请稍候…' : isSignUp ? '创建账户' : '登录'}
      </LedgerButton>
      <p className="text-[13px] text-text-muted">
        {isSignUp ? '已有账户？' : '还没有账户？'}
        <Link
          href={`${isSignUp ? '/sign-in' : '/sign-up'}?next=${encodeURIComponent(next)}`}
          className="ml-1 text-text underline underline-offset-4 hover:text-brand"
        >
          {isSignUp ? '登录' : '注册'}
        </Link>
      </p>
    </form>
  )
}
