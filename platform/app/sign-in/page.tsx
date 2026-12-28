import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthShell, safeNext } from '@/components/auth/auth-shell'
import { authProviders } from '@/lib/auth'
import { getViewer } from '@/lib/session'
import { getServerI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n()
  return { title: t('登录') }
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const { t } = await getServerI18n()
  const params = await searchParams
  const next = safeNext(params.next)
  if (await getViewer()) redirect(next)
  return (
    <AuthShell
      title={t('回到你的评测工作台')}
      description={t('用邮箱验证码登录，首次登录自动创建账户。登录后管理个人提示词与结果，或为平台提示词补充各模型的生成结果。')}
    >
      <AuthForm next={next} providers={authProviders} googleError={params.error === 'google'} />
    </AuthShell>
  )
}
