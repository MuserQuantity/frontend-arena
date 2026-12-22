import Link from 'next/link'
import { ArrowRight, FolderOpen } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Hero } from '@/components/arena/hero'
import { CategoryFilter } from '@/components/arena/category-filter'
import { TaskIndex } from '@/components/arena/task-index'
import { ArenaBoard } from '@/components/arena/arena-board'
import { EmptyState } from '@/components/ledger'
import { SubmitResultDialog } from '@/components/workspace/result-dialog'
import {
  getActiveModels,
  getPlatformBoard,
  getPlatformCategoryCounts,
  getPlatformResultCount,
  getSubmitPrompts,
} from '@/lib/data'
import { resolveCategory } from '@/lib/constants'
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
  const resolvedCategory = category ? (counts[category] ? category : resolveCategory(category)) : undefined
  const activeCategory = resolvedCategory && counts[resolvedCategory] ? resolvedCategory : undefined
  const [board, submitPrompts] = await Promise.all([
    getPlatformBoard({ category: activeCategory }),
    viewer ? getSubmitPrompts(viewer.id) : [],
  ])
  const promptCount = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <div className="@container">
      <SiteHeader />
      <main className="container">
        <Hero models={models} promptCount={promptCount} resultCount={resultCount} />

        <div className="panel mb-10 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:py-3.5 sm:pl-5">
          <p className="text-pretty text-[13.5px] leading-relaxed text-text-muted">
            {viewer
              ? '为平台提示词补充模型结果，搜索选择提示词和模型即可提交；也可以在个人空间管理自己的提示词。'
              : '登录后可以为平台提示词提交各模型的结果，或申请把自己的提示词加入平台。'}
          </p>
          <div className="flex shrink-0 items-center gap-2 [&_.btn]:h-9 [&_.btn]:px-4">
            <Link href={viewer ? '/me' : '/sign-in'} className={viewer ? 'btn btn-outline' : 'btn btn-solid'}>
              {viewer ? '个人空间' : '注册参与'}
              <ArrowRight />
            </Link>
            {viewer && <SubmitResultDialog prompts={submitPrompts} models={models} />}
          </div>
        </div>

        {promptCount > 0 && <CategoryFilter counts={counts} active={activeCategory} />}
        <TaskIndex items={board.map((p) => ({ id: p.id, title: p.title }))} />

        {board.length ? (
          <div className="mt-6 mb-10 border-t border-border">
            <ArenaBoard prompts={board} />
          </div>
        ) : (
          <div className="mb-16">
            <EmptyState icon={FolderOpen} title="暂无内容">
              平台还没有上架的提示词。
            </EmptyState>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
