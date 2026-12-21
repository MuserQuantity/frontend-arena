import { Undo2 } from 'lucide-react'
import { withdrawReview } from '@/app/actions/workspace'
import type { ReviewListItem } from '@/lib/data'
import { REVIEW_KIND_LABEL, REVIEW_STATUS_LABEL, type ReviewKind, type ReviewStatus } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import { ConfirmAction } from '@/components/action-button'
import { StatusPill, reviewTone } from '@/components/ledger'

export function MyReviews({ items }: { items: ReviewListItem[] }) {
  if (!items.length) {
    return (
      <div className="flex flex-col gap-2 py-16">
        <span className="eyebrow">暂无记录</span>
        <p className="text-[14px] text-text-muted">提示词上架、结果上架和新增模型的申请都会出现在这里。</p>
      </div>
    )
  }
  return (
    <ol className="flex flex-col">
      {items.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 border-b border-border py-5 md:flex-row md:items-start md:gap-6">
          <div className="flex w-full shrink-0 items-center gap-3 md:w-44 md:flex-col md:items-start md:gap-1.5">
            <span className="tnum font-mono text-[11px] text-text-dim">#{r.id}</span>
            <span className="eyebrow">{REVIEW_KIND_LABEL[r.kind as ReviewKind] ?? r.kind}</span>
            <StatusPill tone={reviewTone(r.status)}>
              {REVIEW_STATUS_LABEL[r.status as ReviewStatus] ?? r.status}
            </StatusPill>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="text-[14.5px] font-medium text-text">
              {r.title}
              {r.subtitle && <span className="ml-2 font-mono text-[12px] font-normal text-text-dim">{r.subtitle}</span>}
            </span>
            {r.aiSummary ? (
              <p className="text-pretty text-[13px] leading-relaxed text-text-muted">{r.aiSummary}</p>
            ) : (
              <p className="text-[13px] text-text-dim">等待 AI 审核…</p>
            )}
            {r.humanDecision && (
              <p className="text-pretty text-[13px] leading-relaxed text-text">
                <span className="eyebrow mr-2">管理员</span>
                {r.status === 'approved' ? '已通过' : '已拒绝'}
                {r.reviewNote ? `：${r.reviewNote}` : ''}
              </p>
            )}
            <span className="tnum font-mono text-[11px] text-text-dim">
              提交 {formatDate(r.createdAt)} · 更新 {formatDate(r.updatedAt)}
            </span>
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
