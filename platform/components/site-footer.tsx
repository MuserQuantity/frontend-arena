import { SITE_NAME } from '@/lib/constants'

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="container flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex shrink-0 items-center gap-2.5">
          <img src="/logo.png" alt="" width={18} height={18} className="block h-[18px] w-[18px] object-contain" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-text-dim">
            {SITE_NAME}
          </span>
        </div>
        <p className="max-w-[56ch] font-mono text-[11px] leading-relaxed text-text-dim">
          平台结果均由各模型基于同一提示词单次生成，经 AI 自动审核与管理员复核后上架。预览在隔离沙箱中运行，内容为模型原始输出，可能包含错误。
        </p>
      </div>
    </footer>
  )
}
