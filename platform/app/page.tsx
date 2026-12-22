import Link from 'next/link'
import { ArrowRight, FolderOpen } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Hero } from '@/components/arena/hero'
import { CategoryFilter } from '@/components/arena/category-filter'
import { TaskIndex } from '@/components/arena/task-index'
import { ArenaBoard } from '@/components/arena/arena-board'
import { AgentPromptProvider, AgentPromptTrigger } from '@/components/agent-prompt'
import { EmptyState } from '@/components/ledger'
import { SubmitResultDialog } from '@/components/workspace/result-dialog'
import { getKeyInfo } from '@/lib/api-key'
import {
  getActiveModels,
  getAgentPrompts,
  getPlatformBoard,
  getPlatformCategoryCounts,
  getPlatformResultCount,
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
  const [board, agentPrompts, keyInfo] = await Promise.all([
    getPlatformBoard({ category: activeCategory }),
    getAgentPrompts(viewer?.id),
    viewer ? getKeyInfo(viewer.id) : null,
  ])
  const promptCount = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <div className="@container">
      <SiteHeader />
      <AgentPromptProvider
        prompts={agentPrompts}
        models={models}
        signedIn={Boolean(viewer)}
        keyInfo={keyInfo ? { suffix: keyInfo.suffix, stored: keyInfo.stored } : null}
      >
        <main className="container">
          <Hero models={models} promptCount={promptCount} resultCount={resultCount} />

          <div className="panel mb-10 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:py-3.5 sm:pl-5">
            <p className="text-pretty text-[13.5px] leading-relaxed text-text-muted">
              {viewer
                ? '为平台提示词补充模型结果：可手动上传，或点「让 AI 跑」选好题目与模型一键复制提示词，让编程 Agent 通过 API 自动执行并提交。'
                : '登录后可以为平台提示词提交各模型的结果，也可以点「让 AI 跑」一键复制提示词，通过 API 让 AI 工具直接拉题执行。'}
            </p>
            <div className="flex shrink-0 flex-wrap items-center gap-2 [&_.btn]:h-9 [&_.btn]:px-4">
              <AgentPromptTrigger variant="outline" label="让 AI 跑" />
              <Link href={viewer ? '/me' : '/sign-in'} className={viewer ? 'btn btn-outline' : 'btn btn-solid'}>
                {viewer ? '个人空间' : '注册参与'}
                <ArrowRight />
              </Link>
              {viewer && <SubmitResultDialog prompts={agentPrompts} models={models} />}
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
      </AgentPromptProvider>
      <SiteFooter />
    </div>
  )
}
