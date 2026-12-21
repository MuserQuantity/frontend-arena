import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Hero } from '@/components/arena/hero'
import { CategoryFilter } from '@/components/arena/category-filter'
import { TaskIndex } from '@/components/arena/task-index'
import { ArenaBoard } from '@/components/arena/arena-board'
import {
  getActiveModels,
  getPlatformBoard,
  getPlatformCategoryCounts,
  getPlatformResultCount,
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
  const board = await getPlatformBoard(activeCategory)
  const promptCount = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <>
      <SiteHeader />
      <main className="container">
        <Hero models={models} promptCount={promptCount} resultCount={resultCount} />

        <div className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] leading-relaxed text-text-muted">
            {viewer
              ? '点击空缺的模型格子即可为平台提示词提交结果；也可以在个人空间管理自己的提示词。'
              : '登录后可以为平台提示词提交各模型的结果，或申请把自己的提示词加入平台。'}
          </p>
          <Link
            href={viewer ? '/me' : '/sign-in'}
            className="inline-flex shrink-0 items-center gap-1 font-mono text-[11.5px] uppercase tracking-[0.12em] text-text hover:text-brand"
          >
            {viewer ? '个人空间' : '注册参与'}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {promptCount > 0 && <CategoryFilter counts={counts} active={activeCategory} />}
        <TaskIndex items={board.map((p) => ({ id: p.id, title: p.title }))} />

        {board.length ? (
          <ArenaBoard prompts={board} models={models} canSubmit={Boolean(viewer)} defaultSubmitToPlatform />
        ) : (
          <div className="flex flex-col items-start gap-2 border-b border-border py-16">
            <span className="eyebrow">暂无内容</span>
            <p className="text-[14px] text-text-muted">平台还没有上架的提示词。</p>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  )
}
