import { SITE_NAME } from '@/lib/constants'

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="container flex flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <div className="flex shrink-0 items-center gap-2.5">
          <img src="/logo.png" alt="" width={20} height={20} className="block size-5 object-contain" />
          <span className="text-[13px] font-medium text-text-muted">{SITE_NAME}</span>
        </div>
        <p className="max-w-[62ch] text-pretty text-[12px] leading-relaxed text-text-dim">
          平台结果均由各模型基于同一提示词单次生成，经 AI 自动审核与管理员复核后上架。预览在隔离沙箱中运行，内容为模型原始输出，可能包含错误。
        </p>
      </div>
    </footer>
  )
}
