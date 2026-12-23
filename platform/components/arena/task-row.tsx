'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Clock, Columns2 } from 'lucide-react'
import type { BoardPrompt, BoardResults, ListedPrompt } from '@/lib/data'
import { PLATFORM_STATUS_LABEL } from '@/lib/constants'
import { formatLimit, pad2 } from '@/lib/format'
import { cn } from '@/lib/utils'
import { viewTransition } from '@/lib/view-transition'
import { AgentPromptTrigger } from '@/components/agent-prompt'
import { CopyButton } from '@/components/copy-button'
import { StatusPill, platformTone } from '@/components/ledger'
import { LedgerButton } from '@/components/form-bits'
import { PromptText, useBoardData } from './board-data'
import { ModelCard } from './model-card'
import { PREVIEW_STAGE, PreviewModal } from './preview-modal'
import { taskAnchorId } from './task-index'
import { usePreview } from './use-preview'

const PAGE_SIZE = 10

/** Keep the directory anchors and grid space in the document, even when jumping past unloaded rows. */
export function DeferredRows({ prompts, offset }: { prompts: ListedPrompt[]; offset: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (!window.IntersectionObserver) {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect()
        setNear(true)
      }
    }, { rootMargin: '700px 0px' })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])

  const ids = prompts.filter((p) => p.resultCount > 0).map((p) => p.id)
  const url = near && ids.length ? `/board/results?prompt=${ids.join('&prompt=')}` : null
  const { data, error, mutate } = useBoardData<BoardResults>(url)
  return (
    <div ref={ref}>
      {prompts.map((p, i) => (
        <TaskRow
          key={p.id}
          index={offset + i}
          prompt={{ ...p, results: data?.[p.id] ?? [] }}
          personal={false}
          awaiting={!data && p.resultCount ? p : undefined}
          retry={error ? () => void mutate() : undefined}
        />
      ))}
    </div>
  )
}

type Props = {
  prompt: BoardPrompt
  index: number
  personal: boolean
  actions?: React.ReactNode
  awaiting?: ListedPrompt
  retry?: () => void
}

export function TaskRow({ prompt, index, personal, actions, awaiting, retry }: Props) {
  const [open, setOpen] = useState(false)
  const { preview, open: openPreview, change, close } = usePreview(prompt, !personal, morph)
  // `turned` is the direction of the last page turn, or 0 before the first one.
  const [{ page, turned }, setPage] = useState({ page: 0, turned: 0 })
  const total = awaiting?.resultCount ?? prompt.results.length
  const pages = Math.ceil(total / PAGE_SIZE)
  const current = Math.max(0, Math.min(page, pages - 1))
  const visible = prompt.results.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const repeatedModels = awaiting?.repeatedModels ?? new Set(prompt.results.map((r) => r.model.id)).size < total

  /** The screenshot of result `id` grows into the preview when it opens and shrinks back when it closes. */
  function morph(id: string, opening: boolean, update: () => void) {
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
      className={cn('scroll-mt-[calc(var(--topbar-h)+4px)] border-border py-9', index > 0 && 'border-t')}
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
                disabled={!!awaiting || !current}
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
                disabled={!!awaiting || current + 1 === pages}
                onClick={() => setPage({ page: current + 1, turned: 1 })}
              >
                <ChevronRight className="size-4!" />
              </LedgerButton>
            </nav>
          )}
          <AgentPromptTrigger promptId={prompt.id} variant="ghost" label="让 AI 跑" />
          {total > 1 && (
            <LedgerButton disabled={!!awaiting} onClick={() => openPreview({ id: visible[0].id, compare: true })}>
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
          {open && (
            <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-border bg-surface/70 p-5 md:ml-8">
              {prompt.summary && prompt.summary !== prompt.title && (
                <p className="text-[13.5px] leading-relaxed text-text">{prompt.summary}</p>
              )}
              <PromptText
                id={prompt.id}
                initialBody={prompt.body}
                className="font-mono text-[12.5px] leading-[1.75] break-words whitespace-pre-wrap text-text-muted"
              >
                {(body) => (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                    <span className="text-[12px] text-text-dim">
                      提供者 · {prompt.ownerName}
                      <span className="mx-2 text-border-strong">·</span>
                      <code className="font-mono text-[11.5px] break-all">promptId: {prompt.id}</code>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CopyButton variant="ghost" text={body}>复制正文</CopyButton>
                      <AgentPromptTrigger promptId={prompt.id} variant="outline" label="复制 Agent 提示词" />
                    </div>
                  </div>
                )}
              </PromptText>
            </div>
          )}
        </div>
      </div>

      {!total && <p className="mt-5 pl-8 text-[13px] text-text-dim">暂无提交结果</p>}
      {awaiting && retry && (
        <p role="alert" className="mt-5 pl-8 text-[13px] text-text-muted">
          结果暂时无法加载。<LedgerButton variant="ghost" onClick={retry}>重试</LedgerButton>
        </p>
      )}
      <div
        key={current}
        aria-busy={!!awaiting && !retry}
        className="no-scrollbar -mx-1 mt-6 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto px-1 pb-3 empty:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-5"
      >
        {/* Match both caption lines in ModelCard so earlier batches can't move an anchor mid-scroll. */}
        {awaiting && !retry && Array.from({ length: Math.min(total, PAGE_SIZE) }, (_, i) => (
          <div key={i} aria-hidden="true" className="panel flex w-[78%] shrink-0 flex-col p-1.5 md:w-auto">
            <div className="aspect-[16/10] rounded-xl bg-surface-strong" />
            <div className="mt-2.5 mb-1.5 h-[1lh] text-[13px]" />
            {repeatedModels && <div className="mb-1.5 h-[1lh] text-[11.5px]" />}
          </div>
        ))}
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
