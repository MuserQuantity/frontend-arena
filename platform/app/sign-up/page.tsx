import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthShell, safeNext } from '@/components/auth/auth-shell'
import { getViewer } from '@/lib/session'

export const metadata: Metadata = { title: '注册' }

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  if (await getViewer()) redirect(next)
  return (
    <AuthShell
      eyebrow="Sign up · 注册"
      title="加入 Arena，一起实测模型"
      description="创建账户即可拥有个人空间，保存自己的提示词与各模型结果，并向平台投稿。"
    >
      <AuthForm mode="sign-up" next={next} />
    </AuthShell>
  )
}
