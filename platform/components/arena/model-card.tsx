'use client'

import { ArrowUpRight, Plus } from 'lucide-react'
import type { BoardModel, BoardResult } from '@/lib/data'
import { PLATFORM_STATUS_LABEL } from '@/lib/constants'
import { formatDuration, pad2, splitModelName } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ModelIcon, PlaceholderThumb, StatusPill, platformTone } from '@/components/ledger'

type Props = {
  model: BoardModel
  promptIndex: number
  timeLimitSec: number
  result?: BoardResult
  showStatus: boolean
  canSubmit: boolean
  onOpen: () => void
  onSubmit: () => void
}

export function ModelCard({
  model,
  promptIndex,
  timeLimitSec,
  result,
  showStatus,
  canSubmit,
  onOpen,
  onSubmit,
}: Props) {
  const ready = Boolean(result)
  const interactive = ready || canSubmit
  const { base, tier } = splitModelName(model.name)
  const overLimit = result ? result.durationSec > timeLimitSec : false

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={ready ? onOpen : canSubmit ? onSubmit : undefined}
      aria-label={
        ready
          ? `查看 ${model.name} 的结果`
          : canSubmit
            ? `为 ${model.name} 提交结果`
            : `${model.name} 待生成`
      }
      className={cn(
        'group flex w-full flex-col border bg-surface text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-brand',
        ready && 'border-border hover:border-border-strong',
        !ready && canSubmit && 'border-dashed border-border-strong hover:border-text-dim',
        !interactive && 'cursor-default border-border opacity-45',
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
        {ready ? (
          <span className="absolute right-2 top-2 z-10 inline-flex items-center gap-0.5 bg-text px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] text-bg opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            打开
            <ArrowUpRight className="h-3 w-3" strokeWidth={2.2} />
          </span>
        ) : (
          canSubmit && (
            <span className="absolute inset-0 z-10 flex items-center justify-center">
              <span className="inline-flex items-center gap-1 border border-border-strong bg-bg px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-text-muted transition-colors group-hover:border-text group-hover:text-text">
                <Plus className="h-3 w-3" strokeWidth={2.2} />
                提交结果
              </span>
            </span>
          )
        )}
      </div>

      <div className="flex items-center gap-2 px-3 py-2.5">
        <span title={model.name} className="flex min-w-0 flex-1 items-center gap-2 text-text">
          <ModelIcon model={model} size={15} />
          <span className="truncate text-[12.5px] font-medium">{base}</span>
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
          {result ? (
            <span className="tnum">{formatDuration(result.durationSec)}</span>
          ) : canSubmit ? (
            '空缺'
          ) : (
            '待生成'
          )}
        </span>
      </div>
    </button>
  )
}
