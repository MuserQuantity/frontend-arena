import { SiteHeader } from '@/components/site-header'

export function safeNext(next: string | undefined) {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/me'
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <>
      <SiteHeader />
      <main className="container grid min-h-[calc(100dvh-var(--topbar-h))] grid-cols-1 lg:grid-cols-2">
        <section className="flex flex-col justify-center gap-4 border-border py-12 lg:border-r lg:pr-16">
          <span className="eyebrow">{eyebrow}</span>
          <h1 className="max-w-[16ch] text-balance text-[clamp(28px,4vw,44px)] font-semibold leading-[1.1] tracking-[-0.02em] text-text">
            {title}
          </h1>
          <p className="max-w-[48ch] text-pretty text-[14.5px] leading-relaxed text-text-muted">{description}</p>
          <ul className="mt-4 flex flex-col border-t border-border">
            {[
              ['个人空间', '保存私有提示词与各模型结果，记录执行用时'],
              ['平台投稿', '申请提示词上架，或为平台提示词补充模型结果'],
              ['自动审核', '规则检查 + AI 评审，拿不准的交给管理员'],
            ].map(([k, v]) => (
              <li key={k} className="flex items-baseline gap-4 border-b border-border py-3">
                <span className="w-20 shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-text-dim">{k}</span>
                <span className="text-[13px] text-text-muted">{v}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="flex flex-col justify-center py-12 lg:pl-16">
          <div className="w-full max-w-sm">{children}</div>
        </section>
      </main>
    </>
  )
}
