import Link from 'next/link'
import { and, desc, eq, inArray, sql, type SQL } from 'drizzle-orm'
import { ArrowRight } from 'lucide-react'
import { db } from '@/lib/db'
import { reviews } from '@/lib/db/schema'
import { describeReviews } from '@/lib/data'
import { REVIEW_KIND_LABEL, REVIEW_STATUS_LABEL, type ReviewKind, type ReviewStatus } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { StatusPill, reviewTone } from '@/components/ledger'
import { getHarnessSettings } from '@/lib/harness/settings'
import { requireAdminPage } from '@/lib/session'

const STATUS_FILTERS = [
  { key: 'needs_human', label: '待人工', statuses: ['needs_human'] },
  { key: 'running', label: 'AI 审核中', statuses: ['queued', 'ai_reviewing'] },
  { key: 'approved', label: '已通过', statuses: ['approved'] },
  { key: 'rejected', label: '已拒绝', statuses: ['rejected'] },
  { key: 'all', label: '全部', statuses: [] as string[] },
] as const

const KIND_FILTERS = ['prompt', 'result', 'model'] as const

export default async function ReviewQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; kind?: string }>
}) {
  await requireAdminPage()
  const params = await searchParams
  const status = STATUS_FILTERS.find((f) => f.key === params.status) ?? STATUS_FILTERS[0]
  const kind = KIND_FILTERS.find((k) => k === params.kind)

  const conditions: SQL[] = []
  if (status.statuses.length) conditions.push(inArray(reviews.status, [...status.statuses]))
  if (kind) conditions.push(eq(reviews.kind, kind))

  const [rows, counts, settings] = await Promise.all([
    db
      .select()
      .from(reviews)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(status.key === 'needs_human' ? reviews.createdAt : desc(reviews.updatedAt))
      .limit(100),
    db
      .select({ status: reviews.status, count: sql<number>`count(*)::int` })
      .from(reviews)
      .groupBy(reviews.status),
    getHarnessSettings(),
  ])
  const items = await describeReviews(rows)
  const countBy = Object.fromEntries(counts.map((c) => [c.status, c.count])) as Record<string, number>
  const total = counts.reduce((a, c) => a + c.count, 0)
  const countFor = (statuses: readonly string[]) =>
    statuses.length ? statuses.reduce((a, s) => a + (countBy[s] ?? 0), 0) : total
  const auto = (countBy.approved ?? 0) + (countBy.rejected ?? 0)

  const href = (s: string, k?: string) => {
    const q = new URLSearchParams()
    if (s !== 'needs_human') q.set('status', s)
    if (k) q.set('kind', k)
    const str = q.toString()
    return str ? `/admin?${str}` : '/admin'
  }

  return (
    <div className="flex flex-col">
      <section className="grid grid-cols-2 border-b border-border md:grid-cols-4">
        {[
          ['待人工审核', countBy.needs_human ?? 0, 'text-warning'],
          ['AI 审核中', (countBy.queued ?? 0) + (countBy.ai_reviewing ?? 0), 'text-brand'],
          ['已结案', auto, 'text-text'],
          ['AI 审核', settings.enabled ? settings.model : '已关闭', 'text-text'],
        ].map(([label, value, tone]) => (
          <div key={String(label)} className="flex flex-col gap-1.5 border-r border-border py-5 pr-4 pl-4 first:pl-0 last:border-r-0 max-md:[&:nth-child(2)]:border-r-0">
            <span className="eyebrow">{label}</span>
            <span className={cn('tnum truncate font-mono text-[20px] font-medium leading-none', tone)}>
              {value}
            </span>
          </div>
        ))}
      </section>

      <div className="flex flex-col gap-3 border-b border-border py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f.key}
              href={href(f.key, kind)}
              aria-current={f.key === status.key ? 'page' : undefined}
              className={cn(
                'inline-flex h-8 shrink-0 items-center gap-2 border px-3 text-[12.5px] transition-colors',
                f.key === status.key
                  ? 'border-text bg-text text-bg'
                  : 'border-border text-text-muted hover:border-border-strong hover:text-text',
              )}
            >
              {f.label}
              <span className="tnum font-mono text-[11px] opacity-70">{countFor(f.statuses)}</span>
            </Link>
          ))}
        </div>
        <div className="flex gap-1">
          {[undefined, ...KIND_FILTERS].map((k) => (
            <Link
              key={k ?? 'all'}
              href={href(status.key, k)}
              aria-current={k === kind ? 'page' : undefined}
              className={cn(
                'inline-flex h-7 items-center px-2.5 font-mono text-[11px] tracking-[0.06em] transition-colors',
                k === kind ? 'bg-surface-strong text-text' : 'text-text-dim hover:text-text',
              )}
            >
              {k ? REVIEW_KIND_LABEL[k] : '全部类型'}
            </Link>
          ))}
        </div>
      </div>

      {items.length ? (
        <ol className="flex flex-col">
          {items.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/reviews/${r.id}`}
                className="group flex flex-col gap-3 border-b border-border py-4 transition-colors hover:bg-surface md:flex-row md:items-center md:gap-6 md:px-2"
              >
                <div className="flex shrink-0 items-center gap-3 md:w-56">
                  <span className="tnum w-10 font-mono text-[11px] text-text-dim">#{r.id}</span>
                  <span className="eyebrow w-20">{REVIEW_KIND_LABEL[r.kind as ReviewKind]}</span>
                  <StatusPill tone={reviewTone(r.status)}>
                    {REVIEW_STATUS_LABEL[r.status as ReviewStatus] ?? r.status}
                  </StatusPill>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-[14px] font-medium text-text">
                    {r.title}
                    {r.subtitle && (
                      <span className="ml-2 font-mono text-[12px] font-normal text-text-dim">{r.subtitle}</span>
                    )}
                  </span>
                  <span className="line-clamp-1 text-[12.5px] text-text-dim">{r.aiSummary || '等待 AI 审核…'}</span>
                </div>
                <ConfidenceBar verdict={r.aiVerdict} confidence={r.aiConfidence} />
                <div className="flex shrink-0 items-center gap-4 md:w-48 md:justify-end">
                  <span className="truncate text-[12.5px] text-text-muted">{r.submitter}</span>
                  <span className="tnum font-mono text-[11px] text-text-dim">{formatDate(r.createdAt)}</span>
                  <ArrowRight className="hidden h-4 w-4 text-text-dim transition-transform group-hover:translate-x-0.5 group-hover:text-text md:block" />
                </div>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <div className="flex flex-col gap-2 py-16">
          <span className="eyebrow">队列为空</span>
          <p className="text-[14px] text-text-muted">当前筛选下没有审核单。</p>
        </div>
      )}
    </div>
  )
}

const VERDICT_LABEL: Record<string, string> = { approve: '建议通过', reject: '建议拒绝', uncertain: '拿不准' }

function ConfidenceBar({ verdict, confidence }: { verdict: string | null; confidence: number | null }) {
  if (!verdict || confidence === null) {
    return <span className="w-36 shrink-0 font-mono text-[11px] text-text-dim">AI —</span>
  }
  const pct = Math.round(confidence * 100)
  const tone = verdict === 'approve' ? 'bg-success' : verdict === 'reject' ? 'bg-destructive' : 'bg-warning'
  return (
    <span className="flex w-36 shrink-0 flex-col gap-1" title={`AI ${VERDICT_LABEL[verdict] ?? verdict} · ${pct}%`}>
      <span className="flex items-center justify-between font-mono text-[11px] text-text-muted">
        <span>{VERDICT_LABEL[verdict] ?? verdict}</span>
        <span className="tnum">{pct}%</span>
      </span>
      <span className="h-1 w-full bg-surface-strong">
        <span className={cn('block h-full', tone)} style={{ width: `${pct}%` }} />
      </span>
    </span>
  )
}
