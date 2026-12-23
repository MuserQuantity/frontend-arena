import { and, asc, desc, eq } from 'drizzle-orm'
import { ArrowUpRight, ChevronDown, RotateCcw } from 'lucide-react'
import { createPlatformPrompt, setPromptListing } from '@/app/actions/admin'
import { unlistedPromptFilter } from '@/lib/data'
import { db } from '@/lib/db'
import { models, prompts, results, user } from '@/lib/db/schema'
import { formatDate, formatLimit } from '@/lib/format'
import { getHarnessSettings } from '@/lib/harness/settings'
import { shortId } from '@/lib/public-id'
import { requireAdminPage } from '@/lib/session'
import { ConfirmAction } from '@/components/action-button'
import { PlatformPromptTable } from '@/components/admin/platform-prompt-table'
import { CopyButton } from '@/components/copy-button'
import { TabNav } from '@/components/tab-nav'
import { PromptDialog } from '@/components/workspace/prompt-dialog'

export default async function AdminPromptsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminPage()
  const unlisted = (await searchParams).status === 'unlisted'
  const listedFilter = eq(prompts.platformStatus, 'approved')
  const [records, otherCount, settings, runs] = await Promise.all([
    db
      .select({
        id: prompts.id,
        title: prompts.title,
        ...(unlisted && { body: prompts.body, updatedAt: prompts.updatedAt }),
        category: prompts.category,
        timeLimitSec: prompts.timeLimitSec,
        sortOrder: prompts.sortOrder,
        ownerId: prompts.ownerId,
        ownerName: user.name,
        ...(!unlisted && {
          resultCount: db.$count(results, and(eq(results.promptId, prompts.id), eq(results.platformStatus, 'approved'))),
        }),
      })
      .from(prompts)
      .leftJoin(user, eq(user.id, prompts.ownerId))
      .where(unlisted ? unlistedPromptFilter : listedFilter)
      .orderBy(unlisted ? desc(prompts.updatedAt) : asc(prompts.sortOrder), asc(prompts.id)),
    db.$count(prompts, unlisted ? listedFilter : unlistedPromptFilter),
    getHarnessSettings(),
    unlisted
      ? db
          .select({ promptId: results.promptId, id: results.publicId, name: models.name, modelId: results.modelId })
          .from(results)
          .innerJoin(prompts, eq(prompts.id, results.promptId))
          .leftJoin(models, eq(models.id, results.modelId))
          .where(and(unlistedPromptFilter, eq(results.platformStatus, 'approved')))
          .orderBy(desc(results.createdAt), desc(results.id))
      : [],
  ])
  const runsByPrompt = Map.groupBy(runs, (run) => run.promptId)
  const rows = records.map(({ ownerId, ownerName, ...row }) => ({
    ...row,
    ownerName: ownerId === 'system' ? '平台预置' : ownerName ?? '未关联账号',
    hasPersonalSpace: ownerId !== 'system' && ownerName !== null,
    resultCount: row.resultCount ?? runsByPrompt.get(row.id)?.length ?? 0,
  }))

  return (
    <div className="flex flex-col gap-5 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabNav
          label="提示词状态"
          active={unlisted ? 'unlisted' : 'listed'}
          items={[
            { key: 'listed', href: '/admin/prompts', label: '已上架', count: unlisted ? otherCount : rows.length },
            { key: 'unlisted', href: '/admin/prompts?status=unlisted', label: '已下架', count: unlisted ? rows.length : otherCount },
          ]}
        />
        {!unlisted && (
          <PromptDialog
            mode="platform"
            action={createPlatformPrompt}
            defaultTimeLimitSec={settings.defaultTimeLimitSec}
            maxTimeLimitSec={settings.maxTimeLimitSec}
          />
        )}
      </div>
      <p className="text-[13px] leading-relaxed text-text-muted">
        {unlisted
          ? '平台预置提示词没有个人提交者，下架后保留在这里。用户提交的提示词也会留在其个人空间，编辑或重新送审后会从本列表移除。'
          : '拖动左侧手柄调整首页顺序，松开后自动保存。下架不会删除提示词或结果，可在「已下架」中找回。'}
      </p>
      {!unlisted ? (
        <PlatformPromptTable rows={rows} maxTimeLimitSec={settings.maxTimeLimitSec} />
      ) : !rows.length ? (
        <p className="panel px-5 py-6 text-[13px] text-text-dim">暂无已下架的提示词</p>
      ) : (
        <ul aria-label="已下架的提示词" className="panel divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-col gap-2 px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-[14px] font-medium break-words text-text">{row.title}</h3>
                  <p className="flex flex-wrap gap-x-3 text-[12px] text-text-dim">
                    <span className="truncate">{row.ownerName}</span>
                    <span>{row.category}</span>
                    <span>{formatLimit(row.timeLimitSec)}</span>
                    <span>{row.resultCount} 份结果</span>
                    {row.updatedAt && <span>下架于 {formatDate(row.updatedAt)}</span>}
                  </p>
                </div>
                <ConfirmAction
                  action={setPromptListing.bind(null, row.id, true)}
                  title={`重新上架「${row.title}」？`}
                  description="提示词将排在首页末尾，已通过审核的结果也会恢复公开展示。"
                  confirmLabel="重新上架"
                  variant="outline"
                  destructive={false}
                >
                  <RotateCcw />
                  重新上架
                </ConfirmAction>
              </div>
              {row.body && (
                <details className="group">
                  <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-[13px] text-text-muted hover:text-brand [&::-webkit-details-marker]:hidden">
                    查看提示词和结果
                    <ChevronDown className="size-4 group-open:rotate-180" />
                  </summary>
                  <div className="mt-2 rounded-xl bg-surface p-4">
                    <pre className="scroll-slim max-h-80 overflow-auto font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap text-text-muted">
                      {row.body}
                    </pre>
                    <CopyButton variant="ghost" className="mt-2" text={row.body}>复制正文</CopyButton>
                    {row.resultCount > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                        {runsByPrompt.get(row.id)?.map((run) => (
                          <a
                            key={run.id}
                            href={`/r/${run.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-outline"
                          >
                            {run.name ?? run.modelId} {shortId(run.id)}
                            <ArrowUpRight />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
