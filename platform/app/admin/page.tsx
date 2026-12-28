import Link from 'next/link'
import { and, desc, eq, inArray, sql, type SQL } from 'drizzle-orm'
import { ChevronRight, Inbox } from 'lucide-react'
import { db } from '@/lib/db'
import { reviews } from '@/lib/db/schema'
import { describeReviews } from '@/lib/data'
import {
  REVIEW_KIND_LABEL,
  REVIEW_STATUS_LABEL,
  VERDICT_LABEL,
  type ReviewKind,
  type ReviewStatus,
} from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { EmptyState, Meter, StatusPill, reviewTone, verdictTone } from '@/components/ledger'
import { TabNav } from '@/components/tab-nav'
import { getHarnessSettings } from '@/lib/harness/settings'
import { requireAdminPage } from '@/lib/session'
import { getServerI18n } from '@/lib/i18n/server'


const KIND_FILTERS = ['prompt', 'result', 'model'] as const

export default async function ReviewQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; kind?: string }>
}) {
  const [, { t, tv, locale }] = await Promise.all([requireAdminPage(), getServerI18n()])
  const params = await searchParams
  const statusFilters = [
    { key: 'needs_human', label: t('待人工'), statuses: ['needs_human'] },
    { key: 'running', label: t('AI 审核中'), statuses: ['queued', 'ai_reviewing'] },
    { key: 'approved', label: t('已通过'), statuses: ['approved'] },
    { key: 'rejected', label: t('已拒绝'), statuses: ['rejected'] },
    { key: 'all', label: t('全部'), statuses: [] as string[] },
  ] as const
  const status = statusFilters.find((f) => f.key === params.status) ?? statusFilters[0]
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
    <div className="flex flex-col gap-6 pt-6">
      <dl className="panel grid grid-cols-2 lg:grid-cols-4">
        {[
          [t('待人工审核'), countBy.needs_human ?? 0, 'text-warning'],
          [t('AI 审核中'), (countBy.queued ?? 0) + (countBy.ai_reviewing ?? 0), 'text-brand'],
          [t('已结案'), auto, 'text-text'],
          [t('AI 审核'), settings.enabled ? settings.model : t('已关闭'), 'text-text'],
        ].map(([label, value, tone]) => (
          <div
            key={label}
            className="flex min-w-0 flex-col justify-between gap-3 border-border p-5 not-first:border-l max-lg:nth-3:border-l-0 max-lg:nth-[n+3]:border-t"
          >
            <dt className="eyebrow">{label}</dt>
            <dd
              title={String(value)}
              className={cn(
                'tnum truncate font-mono leading-none font-medium',
                typeof value === 'number' ? 'text-[28px] tracking-[-0.03em]' : 'pb-0.5 text-[14px] leading-normal',
                tone,
              )}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <TabNav
          label={t('审核状态')}
          active={status.key}
          items={statusFilters.map((f) => ({
            key: f.key,
            href: href(f.key, kind),
            label: f.label,
            count: countFor(f.statuses),
          }))}
        />
        <TabNav
          label={t('申请类型')}
          active={kind ?? ''}
          items={[undefined, ...KIND_FILTERS].map((k) => ({
            key: k ?? '',
            href: href(status.key, k),
            label: k ? tv(REVIEW_KIND_LABEL[k]) : t('全部类型'),
          }))}
        />
      </div>

      {items.length ? (
        <ol className="panel divide-y divide-border overflow-hidden">
          {items.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/reviews/${r.id}`}
                className="group flex flex-col gap-3 px-5 py-4 -outline-offset-2 transition-colors duration-150 hover:bg-surface md:flex-row md:items-center md:gap-8"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="text-[14px] font-semibold tracking-[-0.01em] text-text">{r.titleKey ? t(r.titleKey) : r.title}</span>
                    <StatusPill tone={reviewTone(r.status)}>
                      {tv(REVIEW_STATUS_LABEL[r.status as ReviewStatus] ?? r.status)}
                    </StatusPill>
                  </span>
                  <span className="line-clamp-1 text-[13px] text-text-muted">{r.aiSummary || t('等待 AI 审核…')}</span>
                  <span className="tnum text-[12px] text-text-dim">
                    {[
                      tv(REVIEW_KIND_LABEL[r.kind as ReviewKind]),
                      r.kind === 'prompt' ? tv(r.subtitle) : r.subtitle,
                      r.submitterKey ? t(r.submitterKey) : r.submitter,
                      `#${r.id}`,
                      formatDate(r.createdAt, locale),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                {r.aiVerdict && r.aiConfidence !== null && (
                  <span className="flex shrink-0 flex-col gap-2 text-[12px] text-text-muted md:w-36">
                    <span className="flex items-center justify-between">
                      <span>AI {tv(VERDICT_LABEL[r.aiVerdict] ?? r.aiVerdict)}</span>
                      <span className="tnum font-mono text-text">{Math.round(r.aiConfidence * 100)}%</span>
                    </span>
                    <Meter share={r.aiConfidence} tone={verdictTone(r.aiVerdict)} />
                  </span>
                )}
                <ChevronRight className="hidden size-4 shrink-0 text-text-dim transition-[translate,color] duration-300 ease-glide group-hover:translate-x-1 group-hover:text-text md:block" />
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState icon={Inbox} title={t('队列为空')}>
          {t('当前筛选下没有审核单。')}
        </EmptyState>
      )}
    </div>
  )
}
