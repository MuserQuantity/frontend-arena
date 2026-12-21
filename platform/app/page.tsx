import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Hero } from '@/components/arena/hero'
import { CategoryFilter } from '@/components/arena/category-filter'
import { TaskIndex } from '@/components/arena/task-index'
import { ArenaBoard } from '@/components/arena/arena-board'
import { SubmitResultDialog } from '@/components/workspace/result-dialog'
import {
  getActiveModels,
  getPlatformBoard,
  getPlatformCategoryCounts,
  getPlatformResultCount,
  getSubmitPrompts,
} from '@/lib/data'
import { getViewer } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { category } = await searchParams
  const [viewer, models, counts, resultCount] = await Promise.all([
    getViewer(),
    getActiveModels(),
    getPlatformCategoryCounts(),
    getPlatformResultCount(),
  ])
  const activeCategory = category && counts[category] ? category : undefined
  const [board, submitPrompts] = await Promise.all([
    getPlatformBoard(activeCategory),
    viewer ? getSubmitPrompts(viewer.id) : [],
  ])
  const promptCount = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <div className="@container">
      <SiteHeader />
      <main className="container">
        <Hero models={models} promptCount={promptCount} resultCount={resultCount} />

        <div className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] leading-relaxed text-text-muted">
            {viewer
              ? '为平台提示词补充模型结果，搜索选择提示词和模型即可提交；也可以在个人空间管理自己的提示词。'
              : '登录后可以为平台提示词提交各模型的结果，或申请把自己的提示词加入平台。'}
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <Link
              href={viewer ? '/me' : '/sign-in'}
              className="inline-flex items-center gap-1 font-mono text-[11.5px] uppercase tracking-[0.12em] text-text hover:text-brand"
            >
              {viewer ? '个人空间' : '注册参与'}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            {viewer && <SubmitResultDialog prompts={submitPrompts} models={models} />}
          </div>
        </div>

        {promptCount > 0 && <CategoryFilter counts={counts} active={activeCategory} />}
        <TaskIndex items={board.map((p) => ({ id: p.id, title: p.title }))} />

        {board.length ? (
          <ArenaBoard prompts={board} models={models} />
        ) : (
          <div className="flex flex-col items-start gap-2 border-b border-border py-16">
            <span className="eyebrow">暂无内容</span>
            <p className="text-[14px] text-text-muted">平台还没有上架的提示词。</p>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
