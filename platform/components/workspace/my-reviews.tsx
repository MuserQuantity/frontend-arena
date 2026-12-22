import { ScanSearch, Undo2 } from 'lucide-react'
import { withdrawReview } from '@/app/actions/workspace'
import type { ReviewListItem } from '@/lib/data'
import { REVIEW_KIND_LABEL, REVIEW_STATUS_LABEL, type ReviewKind, type ReviewStatus } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { ConfirmAction } from '@/components/action-button'
import { EmptyState, StatusPill, reviewTone } from '@/components/ledger'

export function MyReviews({ items }: { items: ReviewListItem[] }) {
  if (!items.length) {
    return (
      <EmptyState icon={ScanSearch} title="暂无记录">
        提示词上架、结果上架和新增模型的申请都会出现在这里。
      </EmptyState>
    )
  }
  return (
    <ol className="panel mt-6 divide-y divide-border">
      {items.map((r) => (
        <li key={r.id} className="flex flex-col gap-4 p-5 md:flex-row md:items-start md:gap-6">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-[14.5px] font-semibold tracking-[-0.01em] text-text">{r.title}</span>
              <StatusPill tone={reviewTone(r.status)}>
                {REVIEW_STATUS_LABEL[r.status as ReviewStatus] ?? r.status}
              </StatusPill>
            </div>
            <span className="tnum text-[12px] text-text-dim">
              {[
                REVIEW_KIND_LABEL[r.kind as ReviewKind] ?? r.kind,
                r.subtitle,
                `#${r.id}`,
                `提交于 ${formatDate(r.createdAt)}`,
                `更新于 ${formatDate(r.updatedAt)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            <p className="max-w-[80ch] text-pretty text-[13px] leading-relaxed text-text-muted">
              {r.aiSummary || '等待 AI 审核…'}
            </p>
            {r.humanDecision && (
              <p className="max-w-[80ch] rounded-lg bg-surface px-3 py-2 text-pretty text-[13px] leading-relaxed text-text">
                管理员{r.status === 'approved' ? '已通过' : '已拒绝'}
                {r.reviewNote ? `：${r.reviewNote}` : ''}
              </p>
            )}
          </div>
          {(r.status === 'queued' || r.status === 'needs_human') && (
            <div className="shrink-0">
              <ConfirmAction
                action={withdrawReview.bind(null, r.id)}
                title="撤回这个申请？"
                description="撤回后对象会回到个人状态，之后可以再次提交。"
                confirmLabel="撤回"
                variant="outline"
                destructive={false}
              >
                <Undo2 />
                撤回
              </ConfirmAction>
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}
