'use client'

import { ArrowUpRight } from 'lucide-react'
import type { BoardResult } from '@/lib/data'
import { PLATFORM_STATUS_LABEL } from '@/lib/constants'
import { formatDuration } from '@/lib/format'
import { shortId } from '@/lib/public-id'
import { cn } from '@/lib/utils'
import { EffortBadge, ModelIcon, StatusPill, platformTone } from '@/components/ledger'
import { ResultThumb } from './result-thumb'

type Props = {
  timeLimitSec: number
  result: BoardResult
  showStatus: boolean
  showSubmitter: boolean
  onOpen: () => void
}

/** Lets the edge light in .result-card follow the pointer. */
function trackPointer(event: React.PointerEvent<HTMLElement>) {
  const card = event.currentTarget
  const { left, top } = card.getBoundingClientRect()
  card.style.setProperty('--x', `${event.clientX - left}px`)
  card.style.setProperty('--y', `${event.clientY - top}px`)
}

export function ModelCard({ timeLimitSec, result, showStatus, showSubmitter, onOpen }: Props) {
  const { model } = result
  return (
    <button
      type="button"
      onClick={onOpen}
      onPointerMove={trackPointer}
      aria-label={`查看 ${model.name} 的结果 ${shortId(result.id)} · ${result.authorName}`}
      style={{ '--tint': model.color } as React.CSSProperties}
      className="result-card panel group flex w-full flex-col p-1.5 text-left"
    >
      <div className="relative aspect-[16/10] w-full">
        <div
          id={`shot-${result.id}`}
          className="absolute inset-0 overflow-hidden rounded-xl bg-surface-strong after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-black/8 after:ring-inset dark:after:ring-white/10"
        >
          <ResultThumb
            card
            result={result}
            className="size-full transition-transform duration-700 ease-glide group-hover:scale-[1.045]"
          />
        </div>
        {showStatus && (
          <StatusPill tone={platformTone(result.status)} className="absolute top-2 left-2 z-1">
            {PLATFORM_STATUS_LABEL[result.status]}
          </StatusPill>
        )}
        <span
          aria-hidden="true"
          className="absolute right-2 bottom-2 z-1 inline-flex h-7 translate-y-2 items-center gap-1 rounded-full bg-black/65 pr-2 pl-3 text-[12px] font-medium text-white opacity-0 backdrop-blur-md transition-[opacity,translate] duration-300 ease-glide group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
        >
          打开 <ArrowUpRight className="size-3.5" />
        </span>
      </div>

      <span className="flex w-full items-center gap-2 px-2 pt-2.5 pb-1.5">
        <ModelIcon model={model} size={16} />
        <span title={model.name} className="truncate text-[13px] font-medium text-text">
          {model.name}
        </span>
        <EffortBadge effort={result.effort} />
        <span
          title={`执行用时 ${formatDuration(result.durationSec)}`}
          className={cn(
            'tnum ml-auto shrink-0 font-mono text-[11.5px]',
            result.durationSec > timeLimitSec ? 'text-destructive' : 'text-text-dim',
          )}
        >
          {formatDuration(result.durationSec)}
        </span>
      </span>
      {showSubmitter && (
        <span className="flex w-full items-center justify-between gap-2 px-2 pb-1.5 text-[11.5px] text-text-dim">
          <span className="truncate">{result.authorName}</span>
          <span className="tnum font-mono">{shortId(result.id)}</span>
        </span>
      )}
    </button>
  )
}
