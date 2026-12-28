import { ScanSearch, Undo2 } from 'lucide-react'
import { withdrawReview } from '@/app/actions/workspace'
import type { ReviewListItem } from '@/lib/data'
import { REVIEW_KIND_LABEL, REVIEW_STATUS_LABEL, type ReviewKind, type ReviewStatus } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { ConfirmAction } from '@/components/action-button'
import { EmptyState, StatusPill, reviewTone } from '@/components/ledger'
import { getServerI18n } from '@/lib/i18n/server'

export async function MyReviews({ items }: { items: ReviewListItem[] }) {
  const { t, tv, locale } = await getServerI18n()
  if (!items.length) {
    return (
      <EmptyState icon={ScanSearch} title={t('暂无记录')}>
        {t('提示词上架、结果上架和新增模型的申请都会出现在这里。')}
      </EmptyState>
    )
  }
  return (
    <ol className="panel mt-6 divide-y divide-border">
      {items.map((r) => (
        <li key={r.id} className="flex flex-col gap-4 p-5 md:flex-row md:items-start md:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-[14.5px] font-semibold tracking-[-0.01em] text-text">{r.titleKey ? t(r.titleKey) : r.title}</span>
              <StatusPill tone={reviewTone(r.status)}>
                {tv(REVIEW_STATUS_LABEL[r.status as ReviewStatus] ?? r.status)}
              </StatusPill>
            </div>
            <span className="tnum text-[12px] text-text-dim">
              {[
                tv(REVIEW_KIND_LABEL[r.kind as ReviewKind] ?? r.kind),
                r.kind === 'prompt' ? tv(r.subtitle) : r.subtitle,
                `#${r.id}`,
                t('提交于 {date}', { date: formatDate(r.createdAt, locale) }),
                t('更新于 {date}', { date: formatDate(r.updatedAt, locale) }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <p className="max-w-[80ch] text-pretty text-[13px] leading-relaxed text-text-muted">
              {r.aiSummary || t('等待 AI 审核…')}
            </p>
            {r.humanDecision && (
              <p className="max-w-[80ch] rounded-lg bg-surface px-3 py-2 text-pretty text-[13px] leading-relaxed text-text">
                {r.status === 'approved' ? t('管理员已通过') : t('管理员已拒绝')}
                {r.reviewNote ? `${locale === 'en' ? ': ' : '：'}${r.reviewNote}` : ''}
              </p>
            )}
          </div>
          {(r.status === 'queued' || r.status === 'needs_human') && (
            <div className="shrink-0">
              <ConfirmAction
                action={withdrawReview.bind(null, r.id)}
                title={t('撤回这个申请？')}
                description={t('撤回后对象会回到个人状态，之后可以再次提交。')}
                confirmLabel={t('撤回')}
                variant="outline"
                destructive={false}
              >
                <Undo2 />
                {t('撤回')}
              </ConfirmAction>
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}
