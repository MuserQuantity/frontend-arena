import type { Metadata } from 'next'
import { savePrompt } from '@/app/actions/workspace'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { PageIntro } from '@/components/ledger'
import { TabNav } from '@/components/tab-nav'
import { ArenaBoard } from '@/components/arena/arena-board'
import { PromptDialog } from '@/components/workspace/prompt-dialog'
import { PromptRowActions } from '@/components/workspace/prompt-row-actions'
import { ModelRequestDialog } from '@/components/workspace/model-request-dialog'
import { SubmitResultDialog } from '@/components/workspace/result-dialog'
import { MyResultsTable } from '@/components/workspace/my-results-table'
import { MyReviews } from '@/components/workspace/my-reviews'
import { ApiKeyPanel } from '@/components/workspace/api-key-panel'
import { getKeyInfo } from '@/lib/api-key'
import { getActiveModels, getMyResults, getMyReviews, getPersonalBoard, getSubmitPrompts } from '@/lib/data'
import { getHarnessSettings } from '@/lib/harness/settings'
import { requireViewerPage } from '@/lib/session'

export const metadata: Metadata = { title: '个人空间' }
export const dynamic = 'force-dynamic'
export const maxDuration = 120

const TABS = ['prompts', 'results', 'reviews', 'api'] as const
type Tab = (typeof TABS)[number]

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const requested = (await searchParams).tab
  const tab: Tab = (TABS as readonly string[]).includes(requested ?? '') ? (requested as Tab) : 'prompts'
  const viewer = await requireViewerPage(tab === 'prompts' ? '/me' : `/me?tab=${tab}`)

  const [models, settings, personal, myResults, myReviews, submitPrompts, keyInfo] = await Promise.all([
    getActiveModels(),
    getHarnessSettings(),
    getPersonalBoard(viewer.id),
    getMyResults(viewer.id),
    getMyReviews(viewer.id),
    getSubmitPrompts(viewer.id),
    tab === 'api' ? getKeyInfo(viewer.id) : null,
  ])
  const openReviews = myReviews.filter((r) => ['queued', 'ai_reviewing', 'needs_human'].includes(r.status)).length

  return (
    <>
      <SiteHeader />
      <main className="container pb-16">
        <PageIntro
          eyebrow="Workspace · 个人空间"
          title={`${viewer.name} 的工作台`}
          description="个人提示词与结果仅自己可见。申请上架后由 AI 自动审核，拿不准时转交管理员人工审核。"
        >
          <ModelRequestDialog variant="outline" />
          <PromptDialog
            action={savePrompt}
            defaultTimeLimitSec={settings.defaultTimeLimitSec}
            maxTimeLimitSec={settings.maxTimeLimitSec}
          />
          <SubmitResultDialog prompts={submitPrompts} models={models} />
        </PageIntro>

        <TabNav
          label="个人空间分区"
          active={tab}
          items={[
            { key: 'prompts', href: '/me', label: '我的提示词', count: personal.length },
            { key: 'results', href: '/me?tab=results', label: '我的结果', count: myResults.length },
            { key: 'reviews', href: '/me?tab=reviews', label: '审核记录', count: openReviews, alert: false },
            { key: 'api', href: '/me?tab=api', label: 'API Key' },
          ]}
        />

        {tab === 'prompts' &&
          (personal.length ? (
            <ArenaBoard
              prompts={personal}
              personal
              promptActions={Object.fromEntries(
                personal.map((p) => [
                  p.id,
                  <PromptRowActions
                    key={p.id}
                    prompt={{
                      id: p.id,
                      title: p.title,
                      summary: p.summary,
                      body: p.body,
                      category: p.category,
                      timeLimitSec: p.timeLimitSec,
                    }}
                    status={p.status}
                    defaultTimeLimitSec={settings.defaultTimeLimitSec}
                    maxTimeLimitSec={settings.maxTimeLimitSec}
                  />,
                ]),
              )}
            />
          ) : (
            <div className="flex flex-col gap-2 py-16">
              <span className="eyebrow">还没有提示词</span>
              <p className="max-w-[56ch] text-[14px] leading-relaxed text-text-muted">
                新建一条个人提示词，再通过「提交结果」上传各模型的生成结果并记录运行信息。满意后可以申请加入平台。
              </p>
            </div>
          ))}

        {tab === 'results' && <MyResultsTable rows={myResults} />}
        {tab === 'reviews' && <MyReviews items={myReviews} />}
        {tab === 'api' && <ApiKeyPanel info={keyInfo} />}
      </main>
      <SiteFooter />
    </>
  )
}
