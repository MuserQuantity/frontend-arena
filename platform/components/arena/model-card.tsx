'use client'

import { ArrowUpRight } from 'lucide-react'
import type { BoardModel, BoardResult } from '@/lib/data'
import { PLATFORM_STATUS_LABEL, effortBadge } from '@/lib/constants'
import { formatDuration, pad2 } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ModelIcon, PlaceholderThumb, StatusPill, platformTone } from '@/components/ledger'

type Props = {
  model: BoardModel
  promptIndex: number
  timeLimitSec: number
  result?: BoardResult
  showStatus: boolean
  onOpen: () => void
}

export function ModelCard({
  model,
  promptIndex,
  timeLimitSec,
  result,
  showStatus,
  onOpen,
}: Props) {
  const ready = Boolean(result)
  const tier = result ? effortBadge(result.effort) : ''
  const overLimit = result ? result.durationSec > timeLimitSec : false

  return (
    <button
      type="button"
      disabled={!ready}
      onClick={ready ? onOpen : undefined}
      aria-label={ready ? `查看 ${model.name} 的结果` : `${model.name} 待生成`}
      className={cn(
        'group flex w-full flex-col border bg-surface text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand',
        ready ? 'border-border hover:border-border-strong' : 'cursor-default border-border opacity-45',
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface-strong">
        <PlaceholderThumb
          color={ready ? model.color : undefined}
          label={`${model.name} · ${pad2(promptIndex + 1)}`}
          className={cn('absolute inset-0 h-full w-full', !ready && 'opacity-60')}
        />
        {showStatus && result && (
          <StatusPill tone={platformTone(result.status)} className="absolute left-2 top-2 z-10">
            {PLATFORM_STATUS_LABEL[result.status]}
          </StatusPill>
        )}
        {ready && (
          <span className="absolute right-2 top-2 z-10 inline-flex items-center gap-0.5 bg-text px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-bg opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            打开
            <ArrowUpRight className="h-3 w-3" strokeWidth={2.2} />
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 px-3 py-2.5">
        <span title={model.name} className="flex min-w-0 flex-1 items-center gap-2 text-text">
          <ModelIcon model={model} size={15} />
          <span className="truncate text-[12.5px] font-medium">{model.name}</span>
          {tier && (
            <span className="shrink-0 border border-border px-1 py-px font-mono text-[9.5px] uppercase leading-none tracking-[0.08em] text-text-dim">
              {tier}
            </span>
          )}
        </span>
        <span
          className={cn(
            'ml-auto inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-mono text-[10.5px] tracking-[0.06em]',
            ready ? 'text-text-dim group-hover:text-text' : 'text-text-dim/70',
            overLimit && 'text-destructive group-hover:text-destructive',
          )}
          title={result ? `执行用时 ${formatDuration(result.durationSec)}` : undefined}
        >
          {result ? <span className="tnum">{formatDuration(result.durationSec)}</span> : '待生成'}
        </span>
      </div>
    </button>
  )
}
