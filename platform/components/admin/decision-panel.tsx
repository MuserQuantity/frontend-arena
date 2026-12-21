'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Check, RotateCcw, X } from 'lucide-react'
import { approveModelRequest, decideReview, rerunReview } from '@/app/actions/admin'
import type { ActionResult } from '@/app/actions/workspace'
import { Textarea } from '@/components/ui/textarea'
import { LedgerButton } from '@/components/form-bits'
import { ModelFields, type ModelDraft } from './model-fields'

export function DecisionPanel({
  reviewId,
  kind,
  status,
  modelDraft,
}: {
  reviewId: number
  kind: string
  status: string
  modelDraft?: ModelDraft
}) {
  const router = useRouter()
  const [note, setNote] = useState('')
  const [pending, startTransition] = useTransition()
  const closed = status === 'withdrawn'
  const busy = status === 'ai_reviewing' || status === 'queued'

  const run = (fn: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const res = await fn()
      if (res.ok) {
        toast.success(res.message ?? '完成')
        router.refresh()
      } else toast.error(res.error)
    })

  if (closed) {
    return <p className="text-[13px] text-text-dim">提交者已撤回该申请，无需处理。</p>
  }

  if (kind === 'model' && status === 'approved') {
    return (
      <p className="text-[13px] leading-relaxed text-text-muted">
        {modelDraft ? (
          <>
            模型 <span className="font-mono text-text">{modelDraft.id}</span> 已上线。
          </>
        ) : (
          '该申请已通过。'
        )}
        如需修改信息或下线，请到
        <Link href="/admin/models" className="mx-1 text-text underline underline-offset-4 hover:text-brand">
          模型
        </Link>
        页操作。
      </p>
    )
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (kind !== 'model') return
        const fd = new FormData(e.currentTarget)
        fd.set('note', note)
        run(() => approveModelRequest(reviewId, fd))
      }}
    >
      {kind === 'model' && modelDraft && (
        <div className="flex flex-col gap-4 border border-border bg-surface p-4">
          <span className="eyebrow">通过后上线的模型信息</span>
          <ModelFields draft={modelDraft} idEditable />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="review-note" className="eyebrow text-text-muted">
          审核备注（提交者可见）
        </label>
        <Textarea
          id="review-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          placeholder="可选：说明通过或拒绝的理由"
          className="min-h-20"
        />
      </div>
      {busy && <p className="text-[12.5px] text-brand">AI 正在审核，人工决定会覆盖 AI 结论。</p>}
      <div className="flex flex-wrap gap-2">
        {kind === 'model' ? (
          <LedgerButton type="submit" variant="solid" disabled={pending}>
            <Check />
            通过并上线模型
          </LedgerButton>
        ) : (
          <LedgerButton
            type="button"
            variant="solid"
            disabled={pending}
            onClick={() => run(() => decideReview(reviewId, 'approved', note))}
          >
            <Check />
            通过
          </LedgerButton>
        )}
        <LedgerButton
          type="button"
          variant="danger"
          disabled={pending}
          onClick={() => run(() => decideReview(reviewId, 'rejected', note))}
        >
          <X />
          拒绝
        </LedgerButton>
        <LedgerButton
          type="button"
          variant="ghost"
          disabled={pending || busy}
          onClick={() => run(() => rerunReview(reviewId))}
          className="ml-auto"
        >
          <RotateCcw />
          重新运行 AI 审核
        </LedgerButton>
      </div>
    </form>
  )
}
