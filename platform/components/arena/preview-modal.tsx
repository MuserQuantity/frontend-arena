'use client'

import { useState } from 'react'
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Columns2, Info, Rows2, Share2, X } from 'lucide-react'
import { toast } from 'sonner'
import type { BoardPrompt, BoardResult } from '@/lib/data'
import { EFFORT_LABEL, PLATFORM_STATUS_LABEL, type Effort } from '@/lib/constants'
import { formatDate, formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LedgerButton, Segmented } from '@/components/form-bits'
import { EffortBadge, ModelIcon, OrbitSpinner, StatusPill, platformTone } from '@/components/ledger'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { ResultThumb } from './result-thumb'

/** View transition name of the first result's stage. */
export const PREVIEW_STAGE = 'result-stage'

type Props = {
  prompt: BoardPrompt
  initialId: number
  compare: boolean
  showStatus: boolean
  /** Receives the result that was showing. */
  onClose: (lastId: number) => void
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
    <Dialog open onOpenChange={(open) => !open && onClose(first.id)}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        // The view transition that opens this replaces the usual dialog animation.
        className="h-dvh max-h-none w-full max-w-none animate-none! rounded-none border-0 bg-stage shadow-none"
        onKeyDown={(event) => {
          // The result picker uses the arrow keys itself.
          if (second || (event.target as Element).closest('[data-slot^=select]')) return
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            setFirstId(nextResult(runs, first.id, event.key === 'ArrowLeft' ? -1 : 1).id)
          }
        }}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 pr-2 pl-4 sm:pr-3 sm:pl-5">
          <DialogTitle className="min-w-0 flex-1 truncate text-[14px] text-nowrap" title={prompt.title}>
            {prompt.title}
          </DialogTitle>
          {second && (
            <Segmented
              label="分屏方式"
              value={layout}
              onChange={setLayout}
              iconsOnPhone
              options={[
                { value: 'columns', label: '左右分屏', icon: Columns2 },
                { value: 'rows', label: '上下分屏', icon: Rows2 },
              ]}
            />
          )}
          <LedgerButton
            aria-pressed={details}
            variant={details ? 'solid' : 'outline'}
            onClick={() => setDetails(!details)}
          >
            <Info /> 详情
          </LedgerButton>
          {runs.length > 1 && (
            <LedgerButton
              variant={second ? 'outline' : 'solid'}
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
            className="size-8 rounded-full px-0 hover:rotate-90 hover:bg-surface-hover"
            onClick={() => onClose(first.id)}
          >
            <X className="size-4!" />
          </LedgerButton>
        </div>
        <div
          className={cn(
            'grid min-h-0 flex-1 grid-cols-1 grid-rows-1 gap-2 px-2 pb-2 sm:gap-3 sm:px-3 sm:pb-3',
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
  const [copied, setCopied] = useState(false)
  const { results, timeLimitSec } = prompt
  const duration = formatDuration(run.durationSec)
  const step = (dir: number) => onChange(nextResult(results, run.id, dir, other?.id).id)
  const title = `${run.model.name} #${run.id} · ${prompt.title}`

  async function copyShareLink() {
    const url = `${window.location.origin}/r/${run.id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('已复制分享链接')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('无法访问剪贴板，请新窗口打开后复制地址')
    }
  }

  return (
    <section
      aria-label={`结果 ${label}`}
      className="@container/pane flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-lift"
    >
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-border px-1.5 @sm/pane:gap-2 @sm/pane:px-2">
        {other && (
          <span className="ml-1 grid size-6 shrink-0 place-items-center rounded-full bg-brand/12 font-mono text-[11.5px] font-semibold text-brand">
            {label}
          </span>
        )}
        <Select value={run.id} onValueChange={(id) => id !== null && onChange(id)}>
          <SelectTrigger
            aria-label={`选择结果 ${label}`}
            title={title}
            className="h-11 w-auto gap-3 border-transparent bg-transparent px-2.5 not-focus-visible:not-data-popup-open:shadow-none hover:bg-surface-strong"
          >
            <ModelIcon model={run.model} size={20} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <span className="truncate text-[13.5px] leading-tight font-semibold">{run.model.name}</span>
                <EffortBadge effort={run.effort} />
              </span>
              <span className="truncate text-[11.5px] leading-tight text-text-dim">
                {run.durationSec > 0 && (
                  <span className={cn('tnum font-mono', run.durationSec > timeLimitSec && 'text-destructive')}>
                    {duration} ·{' '}
                  </span>
                )}
                {[run.agent, run.provider, run.authorName, `#${run.id}`].filter(Boolean).join(' · ')}
              </span>
            </span>
          </SelectTrigger>
          <SelectContent className="w-80 max-w-(--available-width) p-1.5">
            {results.map((r) => (
              <SelectItem key={r.id} value={r.id} disabled={r.id === other?.id} className="py-1.5 pl-1.5">
                <span className="flex items-center gap-3">
                  <ResultThumb
                    result={r}
                    className="aspect-[16/10] h-auto w-18 shrink-0 rounded-md border border-border"
                  />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex items-center gap-1.5">
                      <ModelIcon model={r.model} size={14} />
                      <span className="truncate font-medium">{r.model.name}</span>
                      <EffortBadge effort={r.effort} />
                    </span>
                    <span className="truncate text-[11.5px] text-text-dim">
                      {r.authorName} · #{r.id}
                    </span>
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto flex shrink-0 items-center">
          {showStatus && (
            <StatusPill className="mr-2 hidden @md/pane:inline-flex" tone={platformTone(run.status)}>
              {PLATFORM_STATUS_LABEL[run.status]}
            </StatusPill>
          )}
          {results.length > (other ? 2 : 1) && (
            <div className="hidden @xs/pane:flex">
              <LedgerButton
                variant="ghost"
                aria-label={`${label} 上一份结果`}
                className="size-9 px-0"
                onClick={() => step(-1)}
              >
                <ChevronLeft className="size-4!" />
              </LedgerButton>
              <LedgerButton
                variant="ghost"
                aria-label={`${label} 下一份结果`}
                className="size-9 px-0"
                onClick={() => step(1)}
              >
                <ChevronRight className="size-4!" />
              </LedgerButton>
            </div>
          )}
          {run.status === 'approved' && (
            <LedgerButton
              variant="ghost"
              aria-label={`复制结果 ${label} 分享链接`}
              title="复制分享链接"
              className="size-9 px-0"
              onClick={copyShareLink}
            >
              {copied ? <Check className="size-4! text-success" /> : <Share2 className="size-4!" />}
            </LedgerButton>
          )}
          <a
            href={`/r/${run.id}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`新窗口打开结果 ${label}`}
            title="新窗口打开"
            className="btn btn-ghost size-9 px-0"
          >
            <ArrowUpRight className="size-4!" />
          </a>
        </div>
      </div>
      {details && (
        <dl className="scroll-slim grid max-h-[48%] shrink-0 grid-cols-2 gap-x-6 gap-y-3 overflow-y-auto border-b border-border bg-surface/60 px-4 py-3.5 @lg/pane:grid-cols-3 @4xl/pane:grid-cols-6">
          {[
            ['生成用时 / 时限', `${duration} / ${formatLimit(timeLimitSec)}`],
            ['思考强度', EFFORT_LABEL[run.effort as Effort] || run.effort],
            ['Harness', run.agent],
            ['Provider', run.provider],
            ['提交者', run.authorName],
            ['提交时间', formatDate(run.createdAt)],
            ['备注', run.notes],
          ].map(([key, value]) => (
            <div key={key} className="min-w-0 last:col-span-full">
              <dt className="eyebrow">{key}</dt>
              <dd className="mt-0.5 text-[13px] break-words whitespace-pre-wrap">{value || '—'}</dd>
            </div>
          ))}
        </dl>
      )}
      <ResultFrame key={run.id} result={run} title={title} morphs={label === 'A'} />
    </section>
  )
}

function ResultFrame({ result, title, morphs }: { result: BoardResult; title: string; morphs: boolean }) {
  // The screenshot covers the page until it has loaded, then fades away.
  const [cover, setCover] = useState<'shown' | 'fading' | 'gone'>('shown')
  return (
    <div
      className="relative min-h-0 flex-1 overflow-hidden bg-white"
      style={morphs ? { viewTransitionName: PREVIEW_STAGE } : undefined}
    >
      <iframe
        title={title}
        src={`/render/${result.id}`}
        className="block h-full w-full border-0"
        sandbox="allow-scripts allow-pointer-lock allow-modals allow-popups"
        referrerPolicy="no-referrer"
        onLoad={() => setCover('fading')}
      />
      {cover !== 'gone' && (
        <div
          onTransitionEnd={() => setCover('gone')}
          className={cn(
            'absolute inset-0 grid place-items-center bg-stage transition-opacity duration-500',
            cover === 'fading' && 'pointer-events-none opacity-0',
          )}
        >
          <ResultThumb result={result} className="absolute inset-0 size-full" />
          <span className="relative grid size-22 place-items-center rounded-full bg-panel/75 text-text shadow-pop backdrop-blur-xl">
            <OrbitSpinner />
          </span>
        </div>
      )}
    </div>
  )
}
