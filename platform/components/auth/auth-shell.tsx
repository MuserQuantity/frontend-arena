import { FolderLock, Rocket, ShieldCheck } from 'lucide-react'
import { OrbitLines } from '@/components/orbit-lines'
import { SiteHeader } from '@/components/site-header'
import { getServerI18n } from '@/lib/i18n/server'

export function safeNext(next: string | undefined) {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/me'
}

export async function AuthShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  const { t } = await getServerI18n()
  const features = [
    [FolderLock, t('个人空间'), t('保存私有提示词与各模型结果，记录执行用时')],
    [Rocket, t('平台投稿'), t('申请提示词上架，或为平台提示词补充模型结果')],
    [ShieldCheck, t('自动审核'), t('规则检查 + AI 评审，拿不准的交给管理员')],
  ] as const

  return (
    <div className="overflow-x-clip">
      <SiteHeader />
      <main className="container grid min-h-[calc(100dvh-var(--topbar-h))] content-center gap-x-20 gap-y-10 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div className="flex animate-rise flex-col gap-5 lg:self-end">
          <h1 className="max-w-[16ch] text-balance text-[clamp(30px,4vw,46px)] font-semibold leading-[1.12] tracking-[-0.025em] text-text">
            {title}
          </h1>
          <p className="max-w-[48ch] text-pretty text-[14.5px] leading-[1.75] text-text-muted">{description}</p>
        </div>
        <div className="relative isolate self-center max-lg:max-w-lg lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <OrbitLines className="absolute -top-16 -right-16 -z-10 w-[340px] max-lg:hidden" />
          <section className="panel animate-rise p-6 shadow-dialog [animation-delay:90ms] sm:p-8">
            <h2 className="mb-6 text-[19px] font-semibold tracking-[-0.015em]">{t('登录或注册')}</h2>
            {children}
          </section>
        </div>
        <ul className="flex animate-rise flex-col gap-5 [animation-delay:160ms]">
          {features.map(([Icon, name, text]) => (
            <li key={name} className="flex items-center gap-4">
              <span className="tile size-10 rounded-xl">
                <Icon className="size-[18px]" strokeWidth={1.7} />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[13.5px] font-medium text-text">{name}</span>
                <span className="text-[13px] text-text-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
