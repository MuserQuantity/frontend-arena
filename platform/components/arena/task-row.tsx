'use client'

import { useMemo, useState } from 'react'
import { Clock } from 'lucide-react'
import type { BoardModel, BoardPrompt, BoardResult } from '@/lib/data'
import { PLATFORM_STATUS_LABEL } from '@/lib/constants'
import { formatLimit, pad2 } from '@/lib/format'
import { StatusPill, platformTone } from '@/components/ledger'
import { ModelCard } from './model-card'
import { taskAnchorId } from './task-index'

type Props = {
  prompt: BoardPrompt
  index: number
  models: BoardModel[]
  showPromptStatus: boolean
  showResultStatus: boolean
  canSubmit: boolean
  actions?: React.ReactNode
  onOpenPreview: (modelId: string) => void
  onSubmit: (modelId: string) => void
}

export function TaskRow({
  prompt,
  index,
  models,
  showPromptStatus,
  showResultStatus,
  canSubmit,
  actions,
  onOpenPreview,
  onSubmit,
}: Props) {
  const [open, setOpen] = useState(false)
  const byModel = useMemo(() => {
    const m = new Map<string, BoardResult>()
    for (const r of prompt.results) m.set(r.modelId, r)
    return m
  }, [prompt.results])

  return (
    <article
      id={taskAnchorId(index)}
      className="scroll-mt-[calc(var(--topbar-h)+12px)] border-b border-border py-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-baseline md:gap-4">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="group flex min-w-0 flex-1 items-baseline gap-4 text-left"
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
              <span>
                {prompt.results.length}/{models.length} 模型
              </span>
              {showPromptStatus && (
                <StatusPill tone={platformTone(prompt.status)}>{PLATFORM_STATUS_LABEL[prompt.status]}</StatusPill>
              )}
            </span>
          </span>
          <span className="hidden shrink-0 font-mono text-[11px] uppercase tracking-[0.1em] text-text-dim transition-colors group-hover:text-text sm:inline">
            {open ? '− 完整提示词' : '+ 完整提示词'}
          </span>
        </button>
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

      <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible lg:grid-cols-5">
        {models.map((m) => (
          <div key={m.id} className="w-[78%] shrink-0 snap-start md:w-auto">
            <ModelCard
              model={m}
              promptIndex={index}
              timeLimitSec={prompt.timeLimitSec}
              result={byModel.get(m.id)}
              showStatus={showResultStatus}
              canSubmit={canSubmit}
              onOpen={() => onOpenPreview(m.id)}
              onSubmit={() => onSubmit(m.id)}
            />
          </div>
        ))}
      </div>
    </article>
  )
}
