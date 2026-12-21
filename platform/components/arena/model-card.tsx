'use client'

import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { BoardResult } from '@/lib/data'
import { PLATFORM_STATUS_LABEL, effortBadge } from '@/lib/constants'
import { formatDuration, pad2 } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ModelIcon, PlaceholderThumb, StatusPill, platformTone } from '@/components/ledger'

type Props = {
  promptIndex: number
  timeLimitSec: number
  result: BoardResult
  showStatus: boolean
  showSubmitter: boolean
  onOpen: () => void
}

export function ModelCard({ promptIndex, timeLimitSec, result, showStatus, showSubmitter, onOpen }: Props) {
  const { model } = result
  const [imageError, setImageError] = useState(false)
  const tier = effortBadge(result.effort)
  const overLimit = result.durationSec > timeLimitSec

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`查看 ${model.name} 的结果 #${result.id} · ${result.authorName}`}
      className="group flex w-full flex-col border border-border bg-surface text-left transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-brand"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface-strong">
        {result.hasThumbnail && !imageError ? (
          <img
            src={`/thumbnail/${result.id}`}
            alt=""
            loading="lazy"
            width={640}
            height={400}
            className="absolute inset-0 size-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <PlaceholderThumb
            color={model.color}
            label={`${model.name} · ${pad2(promptIndex + 1)}`}
            className="absolute inset-0 h-full w-full"
          />
        )}
        {showStatus && (
          <StatusPill tone={platformTone(result.status)} className="absolute left-2 top-2 z-10">
            {PLATFORM_STATUS_LABEL[result.status]}
          </StatusPill>
        )}
        <span className="absolute right-2 top-2 z-10 inline-flex items-center gap-0.5 bg-text px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-bg opacity-0 transition-opacity group-hover:opacity-100">
          打开 <ArrowUpRight className="h-3 w-3" strokeWidth={2.2} />
        </span>
      </div>

      <div className="flex w-full items-center gap-2 px-3 py-2.5">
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
            'text-text-dim group-hover:text-text',
            overLimit && 'text-destructive group-hover:text-destructive',
          )}
          title={`执行用时 ${formatDuration(result.durationSec)}`}
        >
          <span className="tnum">{formatDuration(result.durationSec)}</span>
        </span>
      </div>
      {showSubmitter && (
        <span className="flex w-full items-center justify-between gap-2 px-3 pb-2 text-[11px] text-text-dim">
          <span className="truncate">{result.authorName}</span>
          <span className="font-mono">#{result.id}</span>
        </span>
      )}
    </button>
  )
}
