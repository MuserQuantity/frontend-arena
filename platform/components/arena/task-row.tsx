'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Columns2 } from 'lucide-react'
import type { BoardPrompt } from '@/lib/data'
import { PLATFORM_STATUS_LABEL } from '@/lib/constants'
import { formatLimit, pad2 } from '@/lib/format'
import { StatusPill, platformTone } from '@/components/ledger'
import { LedgerButton } from '@/components/form-bits'
import { ModelCard } from './model-card'
import { PreviewModal } from './preview-modal'
import { taskAnchorId } from './task-index'

const PAGE_SIZE = 10

type Props = {
  prompt: BoardPrompt
  index: number
  personal: boolean
  actions?: React.ReactNode
}

export function TaskRow({ prompt, index, personal, actions }: Props) {
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<{ id: number; compare: boolean } | null>(null)
  const [page, setPage] = useState(0)
  const total = prompt.results.length
  const pages = Math.ceil(total / PAGE_SIZE)
  const current = Math.max(0, Math.min(page, pages - 1))
  const visible = prompt.results.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const repeatedModels = new Set(prompt.results.map((r) => r.model.id)).size < total

  return (
    <article id={taskAnchorId(index)} className="scroll-mt-[calc(var(--topbar-h)+12px)] border-b border-border py-6">
      <div className="flex flex-wrap items-center gap-3 md:gap-4">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="group flex min-w-0 flex-auto basis-full items-baseline gap-4 text-left md:basis-72"
        >
          <span className="tnum shrink-0 font-mono text-[13px] leading-none text-text-dim">{pad2(index + 1)}</span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="text-pretty text-[16px] font-medium leading-snug tracking-[-0.01em] text-text">
              {prompt.title}
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-text-dim">
              <span>{prompt.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                限时 {formatLimit(prompt.timeLimitSec)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{total} 份结果</span>
              {personal && (
                <StatusPill tone={platformTone(prompt.status)}>{PLATFORM_STATUS_LABEL[prompt.status]}</StatusPill>
              )}
            </span>
          </span>
          <span className="shrink-0 font-mono text-[11px] tracking-[0.1em] text-text-dim group-hover:text-text">
            {open ? '− 完整提示词' : '+ 完整提示词'}
          </span>
        </button>
        {total > 1 && (
          <div className="flex items-center gap-2 max-md:pl-9">
            {pages > 1 && (
              <nav aria-label={`${prompt.title} 结果翻页`} className="flex items-center gap-1">
                <LedgerButton
                  aria-label="上一页"
                  className="size-8 px-0"
                  disabled={!current}
                  onClick={() => setPage(current - 1)}
                >
                  <ChevronLeft />
                </LedgerButton>
                <span aria-live="polite" className="tnum px-1 font-mono text-[11px] text-text-muted">
                  {current + 1} / {pages}
                </span>
                <LedgerButton
                  aria-label="下一页"
                  className="size-8 px-0"
                  disabled={current + 1 === pages}
                  onClick={() => setPage(current + 1)}
                >
                  <ChevronRight />
                </LedgerButton>
              </nav>
            )}
            <LedgerButton onClick={() => setPreview({ id: visible[0].id, compare: true })}>
              <Columns2 /> 对比
            </LedgerButton>
          </div>
        )}
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-9 md:pl-0">{actions}</div>}
      </div>

      <div
        className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="mt-4 flex flex-col gap-3 border-l-2 border-text bg-surface px-4 py-3">
            {prompt.summary && prompt.summary !== prompt.title && (
              <p className="text-[13px] leading-relaxed text-text-muted">{prompt.summary}</p>
            )}
            <pre className="whitespace-pre-wrap font-mono text-[12.5px] leading-relaxed text-text-muted">
              {prompt.body}
            </pre>
            <span className="font-mono text-[11px] text-text-dim">提供者 · {prompt.ownerName}</span>
          </div>
        </div>
      </div>

      {!total && <p className="mt-5 pl-9 text-[13px] text-text-dim">暂无提交结果</p>}
      <div
        key={current}
        className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 empty:hidden md:grid md:grid-cols-3 md:overflow-visible lg:grid-cols-5"
      >
        {visible.map((result) => (
          <div key={result.id} className="w-[78%] shrink-0 snap-start md:w-auto">
            <ModelCard
              promptIndex={index}
              timeLimitSec={prompt.timeLimitSec}
              result={result}
              showStatus={personal}
              showSubmitter={repeatedModels}
              onOpen={() => setPreview({ id: result.id, compare: false })}
            />
          </div>
        ))}
      </div>
      {preview && (
        <PreviewModal
          prompt={prompt}
          initialId={preview.id}
          compare={preview.compare}
          showStatus={personal}
          onClose={() => setPreview(null)}
        />
      )}
    </article>
  )
}
