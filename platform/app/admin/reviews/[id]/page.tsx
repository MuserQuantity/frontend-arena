import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq, inArray, sql } from 'drizzle-orm'
import { ArrowLeft, ArrowUpRight, Bot, Check, ChevronRight, Minus, X } from 'lucide-react'
import { privatePromptDraft, reviewPromptTitle } from '@/lib/data'
import { db } from '@/lib/db'
import {
  modelRequests,
  models,
  prompts,
  results,
  reviewEvents,
  reviews,
  user,
  type HarnessCheck,
} from '@/lib/db/schema'
import {
  EFFORT_LABEL,
  MODEL_ICONS,
  MODEL_REQUEST_STATUS_LABEL,
  type Effort,
  PLATFORM_STATUS_LABEL,
  REVIEW_KIND_LABEL,
  REVIEW_STATUS_LABEL,
  VERDICT_LABEL,
  type PlatformStatus,
  type ReviewKind,
  type ReviewStatus,
} from '@/lib/constants'
import { formatDate, formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { requireAdminPage } from '@/lib/session'
import { ErrorNote } from '@/components/form-bits'
import { Meter, StatusPill, reviewTone, verdictTone } from '@/components/ledger'
import { DecisionPanel } from '@/components/admin/decision-panel'
import type { ModelDraft } from '@/components/admin/model-fields'

export const maxDuration = 120

const EVENT_LABEL: Record<string, string> = {
  submitted: '提交申请',
  harness_started: 'AI 开始审核',
  auto_approved: 'AI 自动通过',
  auto_rejected: 'AI 自动拒绝',
  escalated: '转交人工审核',
  approved: '管理员通过',
  rejected: '管理员拒绝',
  rerun: '重新运行 AI 审核',
  withdrawn: '提交者撤回',
  target_missing: '提交对象已删除',
}

function slugify(name: string, fallback: string) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return slug.length >= 2 ? slug : fallback
}

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage()
  const id = Number((await params).id)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const [review] = await db.select().from(reviews).where(eq(reviews.id, id)).limit(1)
  if (!review) notFound()

  const events = await db
    .select()
    .from(reviewEvents)
    .where(eq(reviewEvents.reviewId, id))
    .orderBy(asc(reviewEvents.createdAt))
  const actorIds = [...new Set([review.userId, ...events.map((e) => e.actor)].filter((a) => a !== 'harness'))]
  const actors = actorIds.length
    ? await db.select({ id: user.id, name: user.name, email: user.email }).from(user).where(inArray(user.id, actorIds))
    : []
  const actorName = (a: string) => (a === 'harness' ? 'AI 审核' : (actors.find((u) => u.id === a)?.name ?? '未知用户'))
  const submitter = actors.find((u) => u.id === review.userId)

  let target: React.ReactNode = <p className="text-[13px] text-text-dim">提交对象已被删除。</p>
  let modelDraft: ModelDraft | undefined
  let inactivePrompt = false

  if (review.kind === 'result') {
    const [r] = await db
      .select({
        id: results.publicId,
        durationSec: results.durationSec,
        effort: results.effort,
        agent: results.agent,
        provider: results.provider,
        notes: results.notes,
        status: results.platformStatus,
        bytes: sql<number>`octet_length(${results.html})`,
        hasThumbnail: sql<boolean>`${results.thumbnail} is not null`,
        modelName: models.name,
        modelId: results.modelId,
        promptTitle: reviewPromptTitle,
        promptBody: sql<string | null>`case when not ${privatePromptDraft} then ${prompts.body} end`,
        timeLimitSec: sql<number | null>`case when not ${privatePromptDraft} then ${prompts.timeLimitSec} end`,
      })
      .from(results)
      .innerJoin(prompts, eq(prompts.id, results.promptId))
      .leftJoin(models, eq(models.id, results.modelId))
      .where(eq(results.id, review.targetId))
      .limit(1)
    if (r) {
      const over = r.timeLimitSec != null && r.durationSec > r.timeLimitSec
      target = (
        <div className="flex flex-col gap-5">
          <div className="panel overflow-hidden shadow-lift">
            <div className="flex h-12 items-center justify-between border-b border-border pr-2 pl-5">
              <span className="text-[13px] font-medium text-text">沙箱预览</span>
              <a href={`/render/${r.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost">
                新窗口打开 <ArrowUpRight />
              </a>
            </div>
            <div className="aspect-[16/10] w-full bg-white">
              <iframe
                title={`${r.modelName ?? r.modelId} — ${r.promptTitle}`}
                src={`/render/${r.id}`}
                sandbox="allow-scripts allow-pointer-lock allow-modals allow-popups"
                referrerPolicy="no-referrer"
                className="h-full w-full border-0"
              />
            </div>
          </div>
          <Facts
            className="sm:grid-cols-3"
            rows={[
              ['模型', r.modelName ?? r.modelId],
              [
                '用时 / 时限',
                <span key="time" className={cn(over && 'text-destructive')}>
                  {formatDuration(r.durationSec)} / {r.timeLimitSec == null ? '—' : formatLimit(r.timeLimitSec)}
                </span>,
              ],
              ['思考强度', r.effort && (EFFORT_LABEL[r.effort as Effort] ?? r.effort)],
              ['Harness', r.agent],
              ['Provider', r.provider],
              ['体积', `${(r.bytes / 1024).toFixed(1)} KB`],
            ]}
          />
          {(r.hasThumbnail || r.notes) && (
            <div className="grid items-start gap-5 sm:grid-cols-2">
              {r.hasThumbnail && (
                <figure className="flex flex-col gap-2">
                  <figcaption className="eyebrow">提交的缩略图</figcaption>
                  <img
                    src={`/thumbnail/${r.id}`}
                    alt="待核对的结果截图"
                    width={640}
                    height={400}
                    className="w-full rounded-xl border border-border"
                  />
                </figure>
              )}
              {r.notes && (
                <div className="flex flex-col gap-2">
                  <span className="eyebrow">提交备注</span>
                  <p className="text-[13px] leading-relaxed text-text-muted">{r.notes}</p>
                </div>
              )}
            </div>
          )}
          <details className="group panel overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-[13px] font-medium text-text [&::-webkit-details-marker]:hidden">
              <ChevronRight className="size-4 shrink-0 text-text-dim transition-transform duration-300 ease-glide group-open:rotate-90" />
              提示词 · {r.promptTitle}
            </summary>
            <pre className="whitespace-pre-wrap border-t border-border bg-surface/70 px-5 py-4 font-mono text-[12.5px] leading-[1.75] text-text-muted">
              {r.promptBody ?? '提示词已转为个人草稿，当前内容不属于这次审核。'}
            </pre>
          </details>
        </div>
      )
    }
  } else if (review.kind === 'prompt') {
    const [p] = await db.select().from(prompts).where(eq(prompts.id, review.targetId)).limit(1)
    inactivePrompt = !p || p.platformStatus === 'none' || p.platformStatus === 'unlisted'
    if (p?.platformStatus === 'none' && p.ownerId !== 'system') {
      target = <p className="text-[13px] text-text-dim">提示词已转为个人草稿，当前内容不属于这次审核。</p>
    } else if (p) {
      target = (
        <div className="flex flex-col gap-5">
          <article className="panel overflow-hidden">
            <div className="flex flex-col gap-2 p-5">
              <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-text">{p.title}</h2>
              {p.summary && <p className="text-[13.5px] leading-relaxed text-text-muted">{p.summary}</p>}
            </div>
            <pre className="whitespace-pre-wrap border-t border-border bg-surface/70 p-5 font-mono text-[12.5px] leading-[1.75] text-text-muted">
              {p.body}
            </pre>
          </article>
          <Facts
            className="grid-cols-3"
            rows={[
              ['分类', p.category],
              ['执行时限', formatLimit(p.timeLimitSec)],
              ['当前状态', PLATFORM_STATUS_LABEL[p.platformStatus as PlatformStatus] ?? p.platformStatus],
            ]}
          />
        </div>
      )
    }
  } else if (review.kind === 'model') {
    const [m] = await db.select().from(modelRequests).where(eq(modelRequests.id, review.targetId)).limit(1)
    if (m) {
      const [{ next }] = await db.select({ next: sql<number>`coalesce(max(${models.sortOrder}), 0) + 10` }).from(models)
      const lower = m.name.toLowerCase()
      modelDraft = {
        id: m.modelId ?? slugify(m.name, `model-${m.id}`),
        name: m.name,
        vendor: m.vendor,
        icon: MODEL_ICONS.find((i) => lower.includes(i)) ?? '',
        color: '#71717a',
        releaseDate: '',
        description: m.note.slice(0, 400),
        status: 'active',
        sortOrder: Number(next),
      }
      target = (
        <Facts
          rows={[
            ['模型名称', m.name],
            ['厂商', m.vendor],
            ['参考链接', m.url],
            ['申请状态', MODEL_REQUEST_STATUS_LABEL[m.status] ?? m.status],
            ['申请说明', m.note],
          ]}
        />
      )
    }
  }

  const checks = (review.aiChecks ?? []) as HarnessCheck[]
  const deterministic = checks.filter((c) => c.severity !== 'ai')
  const aiChecks = checks.filter((c) => c.severity === 'ai')

  return (
    <div className="flex flex-col gap-6 pt-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link href="/admin" className="btn btn-outline">
          <ArrowLeft />
          返回队列
        </Link>
        <span className="text-[15px] font-semibold tracking-[-0.01em]">
          {REVIEW_KIND_LABEL[review.kind as ReviewKind]}
        </span>
        <StatusPill tone={reviewTone(review.status)}>
          {REVIEW_STATUS_LABEL[review.status as ReviewStatus] ?? review.status}
        </StatusPill>
        <span className="tnum text-[12.5px] text-text-dim">
          #{review.id} · {submitter ? `${submitter.name} · ${submitter.email}` : '未知用户'} ·{' '}
          {formatDate(review.createdAt)}
        </span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-label="提交内容" className="min-w-0">
          {target}
        </section>

        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="harness-heading" className="panel flex flex-col gap-5 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="harness-heading" className="flex shrink-0 items-center gap-2 text-[15px] font-semibold text-text">
                <Bot className="size-4.5 text-brand" strokeWidth={1.8} />
                AI 审核报告
              </h2>
              {review.aiModel && (
                <span className="truncate font-mono text-[11.5px] text-text-dim" title={review.aiModel}>
                  {review.aiModel}
                </span>
              )}
            </div>

            {review.aiVerdict && review.aiConfidence !== null ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-end justify-between">
                  <span className="text-[13.5px] font-medium text-text">
                    AI {VERDICT_LABEL[review.aiVerdict] ?? review.aiVerdict}
                  </span>
                  <span className="tnum font-mono text-[28px] font-medium leading-none tracking-[-0.03em] text-text">
                    {Math.round(review.aiConfidence * 100)}%
                  </span>
                </div>
                <Meter share={review.aiConfidence} tone={verdictTone(review.aiVerdict)} />
              </div>
            ) : (
              <span className="text-[13px] text-text-dim">暂无 AI 结论</span>
            )}

            {review.aiSummary && (
              <p className="text-pretty text-[13px] leading-relaxed text-text-muted">{review.aiSummary}</p>
            )}
            {review.aiError && <ErrorNote className="font-mono text-[12px]">{review.aiError}</ErrorNote>}

            {deterministic.length > 0 && <CheckList title="确定性检查" checks={deterministic} />}
            {aiChecks.length > 0 && <CheckList title="AI 评估项" checks={aiChecks} />}
          </section>

          <section className="panel flex flex-col gap-4 p-5">
            <h2 className="text-[15px] font-semibold text-text">人工决定</h2>
            {review.decidedBy && review.decidedBy !== 'harness' && (
              <p className="text-[13px] leading-relaxed text-text-dim">
                由 {actorName(review.decidedBy)} 于 {review.decidedAt ? formatDate(review.decidedAt) : '—'} 处理
                {review.reviewNote ? `：${review.reviewNote}` : ''}
              </p>
            )}
            {inactivePrompt ? (
              <p className="text-[13px] text-text-muted">
                此审核单已失效。恢复已下架的提示词请前往
                <Link className="ml-1 text-brand" href="/admin/prompts?status=unlisted">平台提示词 · 已下架</Link>。
              </p>
            ) : (
              <DecisionPanel reviewId={review.id} kind={review.kind} status={review.status} modelDraft={modelDraft} />
            )}
          </section>

          <section className="panel flex flex-col gap-4 p-5">
            <h2 className="text-[15px] font-semibold text-text">时间线</h2>
            <ol className="flex flex-col">
              {events.map((e) => (
                <li
                  key={e.id}
                  className="relative flex flex-col gap-0.5 pb-5 pl-6 before:absolute before:top-1.5 before:left-0 before:size-2.5 before:rounded-full before:border-2 before:border-brand before:bg-panel after:absolute after:top-5 after:bottom-0 after:left-[4.5px] after:w-px after:bg-border-strong last:pb-0 last:before:bg-brand last:after:hidden"
                >
                  <span className="text-[13px] font-medium text-text">
                    {EVENT_LABEL[e.action] ?? e.action}
                    <span className="ml-2 font-normal text-text-dim">{actorName(e.actor)}</span>
                  </span>
                  <span className="tnum text-[12px] text-text-dim">
                    {formatDate(e.createdAt)}
                    {e.note ? ` · ${e.note}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}

/** Label and value pairs about the submission; empty values show a dash. */
function Facts({ rows, className }: { rows: [string, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn('panel grid grid-cols-2 gap-x-6 gap-y-4 p-5', className)}>
      {rows.map(([key, value]) => (
        <div key={key} className="min-w-0">
          <dt className="eyebrow">{key}</dt>
          <dd className="tnum mt-1 text-[13.5px] leading-relaxed break-words text-text">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

function CheckList({ title, checks }: { title: string; checks: HarnessCheck[] }) {
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-5">
      <span className="eyebrow">{title}</span>
      <ul className="flex flex-col gap-3.5">
        {checks.map((c) => {
          const Icon = c.pass ? Check : c.severity === 'soft' ? Minus : X
          return (
            <li key={c.id} className="flex gap-3">
              <span
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded-full',
                  c.pass
                    ? 'bg-success/12 text-success'
                    : c.severity === 'soft'
                      ? 'bg-warning/12 text-warning'
                      : 'bg-destructive/12 text-destructive',
                )}
              >
                <Icon aria-label={c.pass ? '通过' : '未通过'} className="size-3" strokeWidth={2.6} />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[13px] font-medium text-text">
                  {c.label}
                  {c.severity === 'hard' && !c.pass && (
                    <span className="ml-2 text-[12px] font-normal text-destructive">硬性</span>
                  )}
                </span>
                <span className="break-words text-[12.5px] leading-relaxed text-text-dim">{c.detail}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
