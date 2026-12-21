'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react'
import type { BoardModel, BoardPrompt } from '@/lib/data'
import { PLATFORM_STATUS_LABEL, effortBadge } from '@/lib/constants'
import { formatDuration, formatLimit, pad2 } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ModelIcon, PlaceholderThumb, RingSpinner, StatusPill, platformTone } from '@/components/ledger'

export type PreviewTarget = { promptIndex: number; modelId: string }

type Props = {
  target: PreviewTarget | null
  prompts: BoardPrompt[]
  models: BoardModel[]
  showStatus: boolean
  onClose: () => void
  onChange: (t: PreviewTarget) => void
}

export function PreviewModal({ target, prompts, models, showStatus, onClose, onChange }: Props) {
  const [loading, setLoading] = useState(true)
  const rootRef = useRef<HTMLDivElement>(null)
  const prompt = target ? prompts[target.promptIndex] : undefined
  const model = target ? models.find((m) => m.id === target.modelId) : undefined
  const result = prompt?.results.find((r) => r.modelId === target?.modelId)
  const open = Boolean(target && prompt && model && result)

  const available = useMemo(
    () => (prompt ? models.filter((m) => prompt.results.some((r) => r.modelId === m.id)) : []),
    [prompt, models],
  )

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!target || available.length < 2) return null
      const i = available.findIndex((m) => m.id === target.modelId)
      const n = available.length
      return available[(((i + dir) % n) + n) % n]
    },
    [target, available],
  )
  const prev = step(-1)
  const next = step(1)

  useEffect(() => {
    if (target) setLoading(true)
  }, [target?.promptIndex, target?.modelId])

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    rootRef.current?.focus()
    return () => previouslyFocused?.focus()
  }, [open])

  useEffect(() => {
    if (!open || !target) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && prev) onChange({ promptIndex: target.promptIndex, modelId: prev.id })
      else if (e.key === 'ArrowRight' && next) onChange({ promptIndex: target.promptIndex, modelId: next.id })
      else if (e.key === 'Tab') {
        const root = rootRef.current
        if (!root) return
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), iframe, [tabindex]:not([tabindex="-1"])'),
        ).filter((el) => el.offsetParent !== null)
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement
        if (!(active instanceof HTMLElement) || !root.contains(active)) {
          e.preventDefault()
          first.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && (active === first || active === root)) {
          e.preventDefault()
          last.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open, target, prev, next, onClose, onChange])

  if (!open || !target || !prompt || !model || !result) return null
  const src = `/render/${result.id}`
  const overLimit = result.durationSec > prompt.timeLimitSec

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${model.name} — ${prompt.title}`}
      className="fixed inset-0 z-50 flex flex-col bg-modal-backdrop outline-none animate-in fade-in duration-200"
    >
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border-strong bg-bg px-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-surface text-text">
            <ModelIcon model={model} size={17} />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="flex items-center gap-2 truncate text-[13px] font-semibold leading-tight text-text">
              {model.name}
              {effortBadge(result.effort) && (
                <span className="shrink-0 border border-border px-1 py-px font-mono text-[9.5px] font-normal uppercase leading-none tracking-[0.08em] text-text-dim">
                  {effortBadge(result.effort)}
                </span>
              )}
              {showStatus && (
                <StatusPill tone={platformTone(result.status)}>{PLATFORM_STATUS_LABEL[result.status]}</StatusPill>
              )}
            </span>
            <span className="truncate font-mono text-[11px] leading-tight text-text-dim">
              {pad2(target.promptIndex + 1)} · {prompt.title}
            </span>
          </div>
        </div>

        <dl className="hidden items-center gap-5 border-r border-border pr-4 lg:flex">
          <div className="flex flex-col items-end gap-0.5">
            <dt className="eyebrow text-[10px]">用时 / 时限</dt>
            <dd className={cn('tnum font-mono text-[12px] text-text', overLimit && 'text-destructive')}>
              {formatDuration(result.durationSec)} / {formatLimit(prompt.timeLimitSec)}
            </dd>
          </div>
          <div className="flex flex-col items-end gap-0.5">
            <dt className="eyebrow text-[10px]">提交者</dt>
            <dd className="max-w-[140px] truncate font-mono text-[12px] text-text">{result.authorName}</dd>
          </div>
          {(
            [
              ['Harness', result.agent],
              ['Provider', result.provider],
            ] as const
          ).map(
            ([label, value]) =>
              value && (
                <div key={label} className="flex flex-col items-end gap-0.5">
                  <dt className="eyebrow text-[10px]">{label}</dt>
                  <dd className="max-w-[140px] truncate font-mono text-[12px] text-text">{value}</dd>
                </div>
              ),
          )}
        </dl>

        <div className="flex items-center">
          <NavBtn
            side="prev"
            disabled={!prev}
            label={prev ? prev.name : '—'}
            title={prev?.name}
            onClick={() => prev && onChange({ promptIndex: target.promptIndex, modelId: prev.id })}
          />
          <NavBtn
            side="next"
            disabled={!next}
            label={next ? next.name : '—'}
            title={next?.name}
            onClick={() => next && onChange({ promptIndex: target.promptIndex, modelId: next.id })}
          />
        </div>
        <div className="ml-1 flex items-center gap-1">
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="hidden h-8 items-center gap-1 border border-border px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-text-muted transition-colors hover:border-border-strong hover:text-text sm:inline-flex"
          >
            源页面 <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭预览"
            className="flex h-8 w-8 items-center justify-center border border-border text-text-muted transition-colors hover:border-border-strong hover:text-text active:scale-[0.97]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 bg-bg">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg">
            <PlaceholderThumb
              color={model.color}
              label={`${model.name} · ${pad2(target.promptIndex + 1)}`}
              className="absolute inset-0 h-full w-full opacity-50"
            />
            <RingSpinner />
          </div>
        )}
        <iframe
          key={src}
          title={`${model.name} — ${prompt.title}`}
          src={src}
          className="h-full w-full border-0 bg-white"
          sandbox="allow-scripts allow-pointer-lock allow-modals allow-popups"
          referrerPolicy="no-referrer"
          onLoad={() => setLoading(false)}
        />
      </div>
    </div>
  )
}

function NavBtn({
  side,
  label,
  title,
  disabled,
  onClick,
}: {
  side: 'prev' | 'next'
  label: string
  title?: string
  disabled: boolean
  onClick: () => void
}) {
  const Icon = side === 'prev' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      aria-label={side === 'prev' ? `上一个模型 ${title ?? ''}` : `下一个模型 ${title ?? ''}`}
      onClick={onClick}
      className="flex h-8 items-center gap-1 border border-border px-2 text-text-muted transition-colors hover:border-border-strong hover:text-text disabled:cursor-default disabled:opacity-40 [&:not(:first-child)]:border-l-0"
    >
      {side === 'prev' && <Icon className="h-4 w-4" />}
      <span className="hidden max-w-[90px] truncate font-mono text-[11px] md:inline">{label}</span>
      {side === 'next' && <Icon className="h-4 w-4" />}
    </button>
  )
}
