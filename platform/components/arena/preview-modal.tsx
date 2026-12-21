'use client'

import { useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Columns2, Info, Rows2, X } from 'lucide-react'
import type { BoardPrompt, BoardResult } from '@/lib/data'
import { EFFORT_LABEL, PLATFORM_STATUS_LABEL, type Effort } from '@/lib/constants'
import { formatDate, formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LedgerButton } from '@/components/form-bits'
import { ModelIcon, RingSpinner, StatusPill, platformTone } from '@/components/ledger'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

type Props = {
  prompt: BoardPrompt
  initialId: number
  compare: boolean
  showStatus: boolean
  onClose: () => void
}

function nextResult(runs: BoardResult[], current: number, dir: number, exclude?: number) {
  const choices = runs.filter((r) => r.id !== exclude)
  const index = choices.findIndex((r) => r.id === current)
  return choices[(index + dir + choices.length) % choices.length]
}

export function PreviewModal({ prompt, initialId, compare, showStatus, onClose }: Props) {
  const runs = prompt.results
  const [firstId, setFirstId] = useState(initialId)
  const [secondId, setSecondId] = useState(() => (compare ? nextResult(runs, initialId, 1)?.id : undefined))
  const [layout, setLayout] = useState<'columns' | 'rows'>(() =>
    window.matchMedia('(max-width: 767px)').matches ? 'rows' : 'columns',
  )
  const [details, setDetails] = useState(false)
  const first = runs.find((r) => r.id === firstId) ?? runs[0]
  const second = runs.find((r) => r.id === secondId && r.id !== first?.id)
  if (!first) return null

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="flex h-dvh max-w-none flex-col gap-0 overflow-hidden bg-bg p-0 ring-0 sm:max-w-none"
        onKeyDown={(event) => {
          if (second || event.target instanceof HTMLSelectElement) return
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            setFirstId(nextResult(runs, first.id, event.key === 'ArrowLeft' ? -1 : 1).id)
          }
        }}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-border-strong px-2 py-2 sm:gap-3 sm:px-4">
          <DialogTitle className="min-w-0 flex-1 truncate text-[13px]" title={prompt.title}>
            {prompt.title}
          </DialogTitle>
          {second && (
            <div className="flex" role="group" aria-label="分屏方式">
              {(
                [
                  ['columns', '左右分屏', Columns2],
                  ['rows', '上下分屏', Rows2],
                ] as const
              ).map(([value, label, Icon]) => (
                <LedgerButton
                  key={value}
                  aria-label={label}
                  title={label}
                  aria-pressed={value === layout}
                  variant={value === layout ? 'solid' : 'outline'}
                  className="px-2"
                  onClick={() => setLayout(value)}
                >
                  <Icon />
                  <span className="hidden sm:inline">{label}</span>
                </LedgerButton>
              ))}
            </div>
          )}
          <LedgerButton
            aria-pressed={details}
            variant={details ? 'solid' : 'outline'}
            className="px-2"
            onClick={() => setDetails(!details)}
          >
            <Info /> 详情
          </LedgerButton>
          {runs.length > 1 && (
            <LedgerButton
              variant={second ? 'outline' : 'solid'}
              className="px-2"
              onClick={() => setSecondId(second ? undefined : nextResult(runs, first.id, 1).id)}
            >
              {!second && <Columns2 />}
              {second ? '退出对比' : '对比'}
            </LedgerButton>
          )}
          <LedgerButton
            aria-label="关闭预览"
            title="关闭预览 (Esc)"
            variant="ghost"
            className="size-8 px-0"
            onClick={onClose}
          >
            <X />
          </LedgerButton>
        </div>
        <div
          className={cn(
            'grid min-h-0 flex-1 grid-cols-1 grid-rows-1 gap-px bg-border-strong',
            second && (layout === 'columns' ? 'grid-cols-2' : 'grid-rows-2'),
          )}
        >
          <Pane
            prompt={prompt}
            run={first}
            other={second}
            label="A"
            details={details}
            showStatus={showStatus}
            onChange={setFirstId}
          />
          {second && (
            <Pane
              prompt={prompt}
              run={second}
              other={first}
              label="B"
              details={details}
              showStatus={showStatus}
              onChange={setSecondId}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

type PaneProps = {
  prompt: BoardPrompt
  run: BoardResult
  other?: BoardResult
  label: string
  details: boolean
  showStatus: boolean
  onChange: (id: number) => void
}

function Pane({ prompt, run, other, label, details, showStatus, onChange }: PaneProps) {
  const { results, timeLimitSec } = prompt
  const effort = EFFORT_LABEL[run.effort as Effort] || run.effort || '—'
  const duration = formatDuration(run.durationSec)
  const step = (dir: number) => onChange(nextResult(results, run.id, dir, other?.id).id)
  const title = `${run.model.name} #${run.id} · ${prompt.title}`

  return (
    <section aria-label={`结果 ${label}`} className="@container/pane flex min-h-0 min-w-0 flex-col bg-bg">
      <div className="flex shrink-0 items-center gap-1 border-b border-border bg-surface p-1.5 @sm/pane:gap-2 @sm/pane:px-3">
        {other && <span className="font-mono text-[11px] font-semibold text-brand">{label}</span>}
        <ModelIcon model={run.model} size={16} className="hidden @xs/pane:inline-block" />
        <select
          value={run.id}
          title={title}
          aria-label={`选择结果 ${label}`}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-8 min-w-0 flex-1 truncate border border-border bg-bg px-1 text-[12px] font-medium @sm/pane:px-2 @sm/pane:text-[13px]"
        >
          {results.map((r) => (
            <option key={r.id} value={r.id} disabled={r.id === other?.id}>
              {r.model.name} · #{r.id} · {r.authorName}
            </option>
          ))}
        </select>
        {showStatus && (
          <StatusPill className="hidden @md/pane:inline-flex" tone={platformTone(run.status)}>
            {PLATFORM_STATUS_LABEL[run.status]}
          </StatusPill>
        )}
        <span className="hidden font-mono text-[11px] text-text-muted @xs/pane:inline">{effort}</span>
        <span
          className={cn(
            'hidden font-mono text-[11px] @xs/pane:inline',
            run.durationSec > timeLimitSec && 'text-destructive',
          )}
        >
          {duration}
        </span>
        {results.length > (other ? 2 : 1) && (
          <div className="hidden @xs/pane:flex">
            <LedgerButton aria-label={`${label} 上一份结果`} className="size-8 px-0" onClick={() => step(-1)}>
              <ChevronLeft />
            </LedgerButton>
            <LedgerButton aria-label={`${label} 下一份结果`} className="size-8 border-l-0 px-0" onClick={() => step(1)}>
              <ChevronRight />
            </LedgerButton>
          </div>
        )}
        <a
          href={`/render/${run.id}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`新窗口打开结果 ${label}`}
          title="新窗口打开"
          className="grid size-8 shrink-0 place-items-center text-text-dim hover:bg-surface-hover hover:text-text"
        >
          <ArrowUpRight className="size-4" />
        </a>
      </div>
      {details ? (
        <dl className="grid max-h-[48%] shrink-0 grid-cols-1 gap-x-4 gap-y-2 overflow-y-auto border-b border-border px-3 py-2 @xs/pane:grid-cols-2 @lg/pane:grid-cols-4">
          {[
            ['生成用时 / 时限', `${duration} / ${formatLimit(timeLimitSec)}`],
            ['思考强度', effort],
            ['Harness', run.agent],
            ['Provider', run.provider],
            ['提交者', run.authorName],
            ['提交时间', formatDate(run.createdAt)],
            ['备注', run.notes],
          ].map(([key, value]) => (
            <div key={key} className="min-w-0 last:col-span-full @lg/pane:last:col-span-2">
              <dt className="eyebrow text-[10px]">{key}</dt>
              <dd className="whitespace-pre-wrap break-words text-[12px]">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="truncate border-b border-border px-3 py-1 font-mono text-[11px] text-text-muted">
          <span className="@xs/pane:hidden">
            {effort} · {duration} ·{' '}
          </span>
          Harness: {run.agent || '—'} · Provider: {run.provider || '—'}
        </div>
      )}
      <ResultFrame key={run.id} id={run.id} title={title} />
    </section>
  )
}

function ResultFrame({ id, title }: { id: number; title: string }) {
  const [loading, setLoading] = useState(true)
  return (
    <div className="relative min-h-0 flex-1 bg-white">
      {loading && (
        <div className="absolute inset-0 grid place-items-center bg-bg">
          <RingSpinner />
        </div>
      )}
      <iframe
        title={title}
        src={`/render/${id}`}
        className="block h-full w-full border-0"
        sandbox="allow-scripts allow-pointer-lock allow-modals allow-popups"
        referrerPolicy="no-referrer"
        onLoad={() => setLoading(false)}
      />
    </div>
  )
}
