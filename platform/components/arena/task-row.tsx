'use client'

import { useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Clock, Columns2 } from 'lucide-react'
import type { BoardPrompt } from '@/lib/data'
import { PLATFORM_STATUS_LABEL } from '@/lib/constants'
import { formatLimit, pad2 } from '@/lib/format'
import { cn } from '@/lib/utils'
import { viewTransition } from '@/lib/view-transition'
import { AgentPromptTrigger } from '@/components/agent-prompt'
import { CopyButton } from '@/components/copy-button'
import { StatusPill, platformTone } from '@/components/ledger'
import { LedgerButton } from '@/components/form-bits'
import { ModelCard } from './model-card'
import { PREVIEW_STAGE, PreviewModal } from './preview-modal'
import { taskAnchorId } from './task-index'
import { usePreview } from './use-preview'

const PAGE_SIZE = 10

type Props = {
  prompt: BoardPrompt
  index: number
  personal: boolean
  actions?: React.ReactNode
}

export function TaskRow({ prompt, index, personal, actions }: Props) {
  const [open, setOpen] = useState(false)
  const { preview, open: openPreview, change, close } = usePreview(prompt, !personal, morph)
  // `turned` is the direction of the last page turn, or 0 before the first one.
  const [{ page, turned }, setPage] = useState({ page: 0, turned: 0 })
  const total = prompt.results.length
  const pages = Math.ceil(total / PAGE_SIZE)
  const current = Math.max(0, Math.min(page, pages - 1))
  const visible = prompt.results.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const repeatedModels = new Set(prompt.results.map((r) => r.model.id)).size < total

  /** The screenshot of result `id` grows into the preview when it opens and shrinks back when it closes. */
  function morph(id: number, opening: boolean, update: () => void) {
    const shot = document.getElementById(`shot-${id}`)
    const name = (value: string) => shot?.style.setProperty('view-transition-name', value)
    if (opening) name(PREVIEW_STAGE)
    const transition = viewTransition(() => {
      name(opening ? '' : PREVIEW_STAGE)
      update()
    })
    if (transition) transition.finished.finally(() => name(''))
    else name('')
  }

  return (
    <article
      id={taskAnchorId(index)}
      className="scroll-mt-[calc(var(--topbar-h)+4px)] border-t border-border py-9 first:border-t-0"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="group flex min-w-0 flex-auto basis-full items-baseline gap-4 rounded-lg text-left outline-offset-4 md:basis-72"
        >
          <span className="tnum shrink-0 font-mono text-[13px] leading-none text-text-dim">{pad2(index + 1)}</span>
          <span className="flex min-w-0 flex-1 flex-col gap-2.5">
            <span className="text-pretty text-[18px] font-semibold leading-snug tracking-[-0.015em] text-text">
              {prompt.title}
            </span>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-text-dim">
              <span className="inline-flex h-[22px] items-center rounded-full bg-surface-strong px-2.5 text-[11.5px] font-medium text-text-muted">
                {prompt.category}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" strokeWidth={1.8} />
                限时 {formatLimit(prompt.timeLimitSec)}
              </span>
              <span>{total} 份结果</span>
              {personal && (
                <StatusPill tone={platformTone(prompt.status)}>{PLATFORM_STATUS_LABEL[prompt.status]}</StatusPill>
              )}
              <span className="inline-flex items-center gap-1 text-text-muted transition-colors group-hover:text-brand">
                完整提示词
                <ChevronDown
                  className={cn('size-3.5 transition-transform duration-300 ease-glide', open && 'rotate-180')}
                />
              </span>
            </span>
          </span>
        </button>
        <div className="flex flex-wrap items-center gap-2 empty:hidden max-md:pl-8">
          {pages > 1 && (
            <nav aria-label={`${prompt.title} 结果翻页`} className="flex items-center gap-1">
              <LedgerButton
                variant="ghost"
                aria-label="上一页"
                className="size-8 rounded-full px-0"
                disabled={!current}
                onClick={() => setPage({ page: current - 1, turned: -1 })}
              >
                <ChevronLeft className="size-4!" />
              </LedgerButton>
              <span aria-live="polite" className="tnum px-1 font-mono text-[12px] text-text-muted">
                {current + 1} / {pages}
              </span>
              <LedgerButton
                variant="ghost"
                aria-label="下一页"
                className="size-8 rounded-full px-0"
                disabled={current + 1 === pages}
                onClick={() => setPage({ page: current + 1, turned: 1 })}
              >
                <ChevronRight className="size-4!" />
              </LedgerButton>
            </nav>
          )}
          <AgentPromptTrigger promptId={prompt.id} variant="ghost" label="让 AI 跑" />
          {total > 1 && (
            <LedgerButton onClick={() => openPreview({ id: visible[0].id, compare: true })}>
              <Columns2 /> 对比
            </LedgerButton>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-8 md:pl-0">{actions}</div>}
      </div>

      <div
        inert={!open}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-400 ease-glide',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-border bg-surface/70 p-5 md:ml-8">
            {prompt.summary && prompt.summary !== prompt.title && (
              <p className="text-[13.5px] leading-relaxed text-text">{prompt.summary}</p>
            )}
            <pre className="whitespace-pre-wrap font-mono text-[12.5px] leading-[1.75] text-text-muted">{prompt.body}</pre>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <span className="text-[12px] text-text-dim">
                提供者 · {prompt.ownerName}
                <span className="mx-2 text-border-strong">·</span>
                <code className="font-mono text-[11.5px]">promptId: {prompt.id}</code>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <CopyButton variant="ghost" text={prompt.body}>
                  复制正文
                </CopyButton>
                <AgentPromptTrigger promptId={prompt.id} variant="outline" label="复制 Agent 提示词" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {!total && <p className="mt-5 pl-8 text-[13px] text-text-dim">暂无提交结果</p>}
      <div
        key={current}
        className="no-scrollbar -mx-1 mt-6 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto px-1 pb-3 empty:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-5"
      >
        {visible.map((result, i) => (
          <div
            key={result.id}
            style={{ '--i': i % 5, '--from': `translateX(${turned * 32}px)` } as React.CSSProperties}
            className={cn('w-[78%] shrink-0 snap-start md:w-auto', turned ? 'page-turn' : 'reveal')}
          >
            <ModelCard
              timeLimitSec={prompt.timeLimitSec}
              result={result}
              showStatus={personal}
              showSubmitter={repeatedModels}
              onOpen={() => openPreview({ id: result.id, compare: false })}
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
          onChange={change}
          onClose={close}
        />
      )}
    </article>
  )
}
