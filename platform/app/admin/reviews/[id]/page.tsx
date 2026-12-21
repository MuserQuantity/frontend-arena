import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc, eq, inArray, sql } from 'drizzle-orm'
import { ArrowLeft, ArrowUpRight, Bot, Check, Cpu, Minus, X } from 'lucide-react'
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
  type PlatformStatus,
  type ReviewKind,
  type ReviewStatus,
} from '@/lib/constants'
import { formatDate, formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { requireAdminPage } from '@/lib/session'
import { StatusPill, reviewTone } from '@/components/ledger'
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

const VERDICT_LABEL: Record<string, string> = { approve: '建议通过', reject: '建议拒绝', uncertain: '拿不准' }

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

  if (review.kind === 'result') {
    const [r] = await db
      .select({
        id: results.id,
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
        promptTitle: prompts.title,
        promptBody: prompts.body,
        timeLimitSec: prompts.timeLimitSec,
      })
      .from(results)
      .innerJoin(prompts, eq(prompts.id, results.promptId))
      .leftJoin(models, eq(models.id, results.modelId))
      .where(eq(results.id, review.targetId))
      .limit(1)
    if (r) {
      const over = r.durationSec > r.timeLimitSec
      target = (
        <div className="flex flex-col gap-5">
          <dl className="grid grid-cols-2 border-t border-border sm:grid-cols-3">
            {[
              ['模型', r.modelName ?? r.modelId],
              ['用时 / 时限', `${formatDuration(r.durationSec)} / ${formatLimit(r.timeLimitSec)}`],
              ['思考强度', r.effort ? (EFFORT_LABEL[r.effort as Effort] ?? r.effort) : '—'],
              ['Harness', r.agent || '—'],
              ['Provider', r.provider || '—'],
              ['体积', `${(r.bytes / 1024).toFixed(1)} KB`],
            ].map(([k, v], i) => (
              <div key={k} className="flex flex-col gap-1 border-b border-border py-3 pr-3">
                <dt className="eyebrow text-[10px]">{k}</dt>
                <dd className={cn('truncate font-mono text-[12.5px] text-text', i === 1 && over && 'text-destructive')}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="eyebrow">沙箱预览</span>
              <a
                href={`/render/${r.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.1em] text-text-muted hover:text-text"
              >
                新窗口打开 <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="aspect-[16/10] w-full border border-border bg-white">
              <iframe
                title={`${r.modelName ?? r.modelId} — ${r.promptTitle}`}
                src={`/render/${r.id}`}
                sandbox="allow-scripts allow-pointer-lock allow-modals allow-popups"
                referrerPolicy="no-referrer"
                className="h-full w-full border-0"
              />
            </div>
          </div>
          {r.hasThumbnail && (
            <div className="flex flex-col gap-2">
              <span className="eyebrow">提交的缩略图</span>
              <img src={`/thumbnail/${r.id}`} alt="待核对的结果截图" width={640} height={400} className="w-full max-w-sm border border-border" />
            </div>
          )}
          {r.notes && (
            <div className="flex flex-col gap-1.5">
              <span className="eyebrow">提交备注</span>
              <p className="text-[13px] leading-relaxed text-text-muted">{r.notes}</p>
            </div>
          )}
          <details className="group border border-border bg-surface">
            <summary className="cursor-pointer px-4 py-3 text-[13px] text-text">
              提示词 · {r.promptTitle}
            </summary>
            <pre className="whitespace-pre-wrap border-t border-border px-4 py-3 font-mono text-[12px] leading-relaxed text-text-muted">
              {r.promptBody}
            </pre>
          </details>
        </div>
      )
    }
  } else if (review.kind === 'prompt') {
    const [p] = await db.select().from(prompts).where(eq(prompts.id, review.targetId)).limit(1)
    if (p) {
      target = (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-3 border-y border-border">
            {[
              ['分类', p.category],
              ['执行时限', formatLimit(p.timeLimitSec)],
              ['当前状态', PLATFORM_STATUS_LABEL[p.platformStatus as PlatformStatus] ?? p.platformStatus],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1 border-r border-border py-3 pr-3 pl-3 first:pl-0 last:border-r-0">
                <dt className="eyebrow text-[10px]">{k}</dt>
                <dd className="font-mono text-[12.5px] text-text">{v}</dd>
              </div>
            ))}
          </dl>
          <h2 className="text-[18px] font-semibold text-text">{p.title}</h2>
          {p.summary && <p className="text-[13.5px] leading-relaxed text-text-muted">{p.summary}</p>}
          <pre className="whitespace-pre-wrap border-l-2 border-text bg-surface px-4 py-3 font-mono text-[12.5px] leading-relaxed text-text-muted">
            {p.body}
          </pre>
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
        <dl className="flex flex-col border-t border-border">
          {[
            ['模型名称', m.name],
            ['厂商', m.vendor || '—'],
            ['参考链接', m.url || '—'],
            ['申请说明', m.note || '—'],
            ['申请状态', MODEL_REQUEST_STATUS_LABEL[m.status] ?? m.status],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-4 border-b border-border py-3">
              <dt className="eyebrow w-24 shrink-0 pt-0.5">{k}</dt>
              <dd className="min-w-0 break-words text-[13.5px] leading-relaxed text-text">{v}</dd>
            </div>
          ))}
        </dl>
      )
    }
  }

  const checks = (review.aiChecks ?? []) as HarnessCheck[]
  const deterministic = checks.filter((c) => c.severity !== 'ai')
  const aiChecks = checks.filter((c) => c.severity === 'ai')
  const pct = review.aiConfidence !== null ? Math.round(review.aiConfidence * 100) : null

  return (
    <div className="flex flex-col gap-8 pt-6">
      <div className="flex flex-col gap-3">
        <Link href="/admin" className="inline-flex w-fit items-center gap-1 text-[12.5px] text-text-dim hover:text-text">
          <ArrowLeft className="h-3.5 w-3.5" />
          返回队列
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className="tnum font-mono text-[12px] text-text-dim">#{review.id}</span>
          <span className="eyebrow">{REVIEW_KIND_LABEL[review.kind as ReviewKind]}</span>
          <StatusPill tone={reviewTone(review.status)}>
            {REVIEW_STATUS_LABEL[review.status as ReviewStatus] ?? review.status}
          </StatusPill>
          <span className="text-[12.5px] text-text-muted">
            {submitter ? `${submitter.name} · ${submitter.email}` : '未知用户'}
          </span>
          <span className="tnum font-mono text-[11px] text-text-dim">{formatDate(review.createdAt)}</span>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="target-heading" className="flex min-w-0 flex-col gap-4">
          <h2 id="target-heading" className="eyebrow">
            提交内容
          </h2>
          {target}
        </section>

        <section aria-labelledby="harness-heading" className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-4 border border-border p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="harness-heading" className="flex items-center gap-2 text-[14px] font-semibold text-text">
                <Bot className="h-4 w-4" />
                AI 审核报告
              </h2>
              {review.aiModel && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-text-dim">
                  <Cpu className="h-3 w-3" />
                  {review.aiModel}
                </span>
              )}
            </div>

            {review.aiVerdict && pct !== null ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] font-medium text-text">
                    AI {VERDICT_LABEL[review.aiVerdict] ?? review.aiVerdict}
                  </span>
                  <span className="tnum font-mono text-[20px] font-medium leading-none text-text">{pct}%</span>
                </div>
                <div className="h-1.5 w-full bg-surface-strong">
                  <div
                    className={cn(
                      'h-full',
                      review.aiVerdict === 'approve'
                        ? 'bg-success'
                        : review.aiVerdict === 'reject'
                          ? 'bg-destructive'
                          : 'bg-warning',
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-[12.5px] text-text-dim">暂无 AI 结论</span>
            )}

            {review.aiSummary && (
              <p className="text-pretty text-[13px] leading-relaxed text-text-muted">{review.aiSummary}</p>
            )}
            {review.aiError && (
              <p className="border-l-2 border-destructive bg-surface px-3 py-2 font-mono text-[11.5px] leading-relaxed text-destructive">
                {review.aiError}
              </p>
            )}

            {deterministic.length > 0 && <CheckList title="确定性检查" checks={deterministic} />}
            {aiChecks.length > 0 && <CheckList title="AI 评估项" checks={aiChecks} />}
          </div>

          <div className="flex flex-col gap-4 border border-border p-5">
            <h2 className="text-[14px] font-semibold text-text">人工决定</h2>
            {review.decidedBy && review.decidedBy !== 'harness' && (
              <p className="text-[12.5px] text-text-dim">
                由 {actorName(review.decidedBy)} 于 {review.decidedAt ? formatDate(review.decidedAt) : '—'} 处理
                {review.reviewNote ? `：${review.reviewNote}` : ''}
              </p>
            )}
            <DecisionPanel reviewId={review.id} kind={review.kind} status={review.status} modelDraft={modelDraft} />
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="eyebrow">时间线</h2>
            <ol className="flex flex-col border-l border-border">
              {events.map((e) => (
                <li key={e.id} className="relative flex flex-col gap-0.5 py-2 pl-4">
                  <span aria-hidden="true" className="absolute -left-[3px] top-3.5 h-1.5 w-1.5 bg-text-dim" />
                  <span className="text-[13px] text-text">
                    {EVENT_LABEL[e.action] ?? e.action}
                    <span className="ml-2 text-[12px] text-text-dim">{actorName(e.actor)}</span>
                  </span>
                  <span className="tnum font-mono text-[11px] text-text-dim">
                    {formatDate(e.createdAt)}
                    {e.note ? ` · ${e.note}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  )
}

function CheckList({ title, checks }: { title: string; checks: HarnessCheck[] }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="eyebrow">{title}</span>
      <ul className="flex flex-col border-t border-border">
        {checks.map((c) => {
          const Icon = c.pass ? Check : c.severity === 'soft' ? Minus : X
          return (
            <li key={c.id} className="flex gap-3 border-b border-border py-2.5">
              <Icon
                aria-label={c.pass ? '通过' : '未通过'}
                className={cn(
                  'mt-0.5 h-4 w-4 shrink-0',
                  c.pass ? 'text-success' : c.severity === 'soft' ? 'text-warning' : 'text-destructive',
                )}
              />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[13px] text-text">
                  {c.label}
                  {c.severity === 'hard' && !c.pass && (
                    <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.1em] text-destructive">硬性</span>
                  )}
                </span>
                <span className="break-words text-[12px] leading-relaxed text-text-dim">{c.detail}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
