import { ArrowUpRight, Send, Trash2 } from 'lucide-react'
import { deleteResult, requestResultListing } from '@/app/actions/workspace'
import { PLATFORM_STATUS_LABEL, effortBadge, type PlatformStatus } from '@/lib/constants'
import { formatDate, formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ActionButton, ConfirmAction } from '@/components/action-button'
import { StatusPill, platformTone } from '@/components/ledger'

type Row = {
  id: number
  promptTitle: string
  promptStatus: string
  timeLimitSec: number
  modelId: string
  modelName: string | null
  durationSec: number
  effort: string
  agent: string
  provider: string
  status: string
  createdAt: string
}

export function MyResultsTable({ rows }: { rows: Row[] }) {
  if (!rows.length) {
    return (
      <div className="flex flex-col gap-2 py-16">
        <span className="eyebrow">暂无结果</span>
        <p className="text-[14px] text-text-muted">点击页面右上角的「提交结果」，搜索选择提示词和模型即可提交。</p>
      </div>
    )
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] border-collapse text-left">
        <thead>
          <tr className="border-b border-border">
            {['提示词', '模型', '用时 / 时限', '状态', '提交时间', ''].map((h, i) => (
              <th key={i} scope="col" className="eyebrow py-3 pr-4 font-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const status = r.status as PlatformStatus
            const over = r.durationSec > r.timeLimitSec
            const canList = (status === 'none' || status === 'rejected') && r.promptStatus === 'approved'
            return (
              <tr key={r.id} className="border-b border-border">
                <td className="max-w-[280px] py-3 pr-4">
                  <span className="block truncate text-[13.5px] text-text">{r.promptTitle}</span>
                  {(r.agent || r.provider) && (
                    <span className="font-mono text-[11px] text-text-dim">
                      {[r.agent, r.provider].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </td>
                <td className="py-3 pr-4 text-[13px] text-text-muted">
                  {r.modelName ?? r.modelId}
                  {effortBadge(r.effort) && (
                    <span className="ml-1.5 border border-border px-1 py-px font-mono text-[9.5px] uppercase tracking-[0.08em] text-text-dim">
                      {effortBadge(r.effort)}
                    </span>
                  )}
                </td>
                <td className={cn('tnum py-3 pr-4 font-mono text-[12.5px]', over ? 'text-destructive' : 'text-text')}>
                  {formatDuration(r.durationSec)} / {formatLimit(r.timeLimitSec)}
                </td>
                <td className="py-3 pr-4">
                  <StatusPill tone={platformTone(status)}>{PLATFORM_STATUS_LABEL[status]}</StatusPill>
                </td>
                <td className="tnum py-3 pr-4 font-mono text-[12px] text-text-dim">{formatDate(r.createdAt)}</td>
                <td className="py-3">
                  <div className="flex items-center justify-end gap-1">
                    <a
                      href={`/render/${r.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 px-2 text-[12.5px] text-text-dim hover:text-text"
                    >
                      预览
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    {canList && (
                      <ActionButton action={requestResultListing.bind(null, r.id)}>
                        <Send />
                        申请上架
                      </ActionButton>
                    )}
                    {status !== 'approved' && (
                      <ConfirmAction
                        action={deleteResult.bind(null, r.id)}
                        title="删除这个结果？"
                        description="结果会被永久删除，审核中的申请会被撤回。"
                        confirmLabel="删除"
                        variant="ghost"
                      >
                        <Trash2 />
                        <span className="sr-only">删除</span>
                      </ConfirmAction>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
