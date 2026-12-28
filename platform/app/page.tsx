import Link from 'next/link'
import { ArrowRight, FolderOpen } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Hero } from '@/components/arena/hero'
import { CategoryFilter } from '@/components/arena/category-filter'
import { TaskIndex } from '@/components/arena/task-index'
import { PlatformBoard } from '@/components/arena/arena-board'
import { AgentPromptProvider, AgentPromptTrigger } from '@/components/agent-prompt'
import { EmptyState } from '@/components/ledger'
import { SubmitResultDialog } from '@/components/workspace/result-dialog'
import { getKeyInfo } from '@/lib/api-key'
import { getActiveModels, getAgentPrompts, getPlatformIndex, getPlatformResults } from '@/lib/data'
import { BOARD_BATCH_SIZE, resolveCategory } from '@/lib/constants'
import { getViewer } from '@/lib/session'
import { getServerI18n } from '@/lib/i18n/server'
import { T } from '@/components/i18n/provider'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const [{ category }, viewer, models, catalog] = await Promise.all([
    searchParams,
    getViewer(),
    getActiveModels(),
    getPlatformIndex(),
  ])
  const counts: Record<string, number> = {}
  let resultCount = 0
  for (const prompt of catalog) {
    counts[prompt.category] = (counts[prompt.category] ?? 0) + 1
    resultCount += prompt.resultCount
  }
  const requested = typeof category === 'string' ? category : ''
  const resolved = Object.hasOwn(counts, requested) ? requested : resolveCategory(requested)
  const activeCategory = resolved && Object.hasOwn(counts, resolved) ? resolved : undefined
  const board = activeCategory ? catalog.filter((p) => p.category === activeCategory) : catalog
  const { t } = await getServerI18n()
  const [initialResults, agentPrompts, keyInfo] = await Promise.all([
    getPlatformResults(board.slice(0, BOARD_BATCH_SIZE).map((p) => p.id)),
    viewer ? getAgentPrompts(viewer.id) : catalog,
    viewer ? getKeyInfo(viewer.id) : null,
  ])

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
          <Hero models={models} promptCount={catalog.length} resultCount={resultCount} />

          <div className="panel mb-10 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:py-3.5 sm:pl-5">
            <p className="text-pretty text-[13.5px] leading-relaxed text-text-muted">
              {viewer ? (
                <T id="为平台提示词补充模型结果：可手动上传，或点「让 AI 跑」选好题目与模型一键复制提示词，让编程 Agent 通过 API 自动执行并提交。" />
              ) : (
                <T id="登录后可以为平台提示词提交各模型的结果，也可以点「让 AI 跑」一键复制提示词，通过 API 让 AI 工具直接拉题执行。" />
              )}
            </p>
            <div className="flex shrink-0 flex-wrap items-center gap-2 [&_.btn]:h-9 [&_.btn]:px-4">
              <AgentPromptTrigger variant="outline" label={t('让 AI 跑')} />
              <Link href={viewer ? '/me' : '/sign-in'} className={viewer ? 'btn btn-outline' : 'btn btn-solid'}>
                {viewer ? t('个人空间') : t('注册参与')}
                <ArrowRight />
              </Link>
              {viewer && <SubmitResultDialog prompts={agentPrompts} models={models} />}
            </div>
          </div>

          {catalog.length > 0 && <CategoryFilter counts={counts} active={activeCategory} />}
          <TaskIndex items={board} />

          {board.length ? (
            <div className="mt-6 mb-10 border-t border-border">
              <PlatformBoard prompts={board} initialResults={initialResults} />
            </div>
          ) : (
            <div className="mb-16">
              <EmptyState icon={FolderOpen} title={t('暂无内容')}>
                <T id="平台还没有上架的提示词。" />
              </EmptyState>
            </div>
          )}
        </main>
      </AgentPromptProvider>
      <SiteFooter />
    </div>
  )
}
