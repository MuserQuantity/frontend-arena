import Link from 'next/link'
import { SITE_NAME } from '@/lib/constants'
import { T } from '@/components/i18n/provider'

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="container flex flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2">
          <span className="flex items-center gap-2.5">
            <img src="/icon.svg" alt="" width={20} height={20} className="block size-5 object-contain" />
            <span className="text-[13px] font-medium text-text-muted">{SITE_NAME}</span>
          </span>
          <nav className="flex items-center gap-4 text-[12.5px] text-text-dim">
            <Link href="/privacy" className="transition-colors hover:text-text">
              <T id="隐私政策" />
            </Link>
            <Link href="/terms" className="transition-colors hover:text-text">
              <T id="服务条款" />
            </Link>
          </nav>
        </div>
        <p className="max-w-[62ch] text-pretty text-[12px] leading-relaxed text-text-dim">
          <T id="平台结果均由各模型基于同一提示词单次生成，经 AI 自动审核与管理员复核后上架。预览在隔离沙箱中运行，内容为模型原始输出，可能包含错误。" />
        </p>
      </div>
    </footer>
  )
}
