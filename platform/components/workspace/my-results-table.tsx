import { ArrowUpRight, Rocket, Send, Trash2 } from 'lucide-react'
import { deleteResult, requestResultListing } from '@/app/actions/workspace'
import { PLATFORM_STATUS_LABEL, resultDisplayStatus, type PlatformStatus } from '@/lib/constants'
import { formatDate, formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ActionButton, ConfirmAction } from '@/components/action-button'
import { EffortBadge, EmptyState, StatusPill, platformTone } from '@/components/ledger'

type Row = {
  id: number
  publicId: string
  promptTitle: string
  promptStatus: string
  timeLimitSec: number | null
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
      <EmptyState icon={Rocket} title="暂无结果">
        点击页面右上角的「提交结果」，搜索选择提示词和模型即可提交。
      </EmptyState>
    )
  }
  return (
    <div className="panel scroll-slim mt-6 overflow-x-auto">
      <table className="data-table min-w-[900px]">
        <thead>
          <tr>
            {['提示词', '模型', '用时 / 时限', '状态', '提交时间'].map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
            <th scope="col">
              <span className="sr-only">操作</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const status = r.status as PlatformStatus
            const displayStatus = resultDisplayStatus(status, r.promptStatus)
            const over = r.timeLimitSec != null && r.durationSec > r.timeLimitSec
            const canList = (status === 'none' || status === 'rejected') && r.promptStatus === 'approved'
            return (
              <tr key={r.id}>
                <td className="max-w-[280px]">
                  <span className="block truncate text-[13.5px] font-medium text-text">{r.promptTitle}</span>
                  {(r.agent || r.provider) && (
                    <span className="text-[12px] text-text-dim">
                      {[r.agent, r.provider].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </td>
                <td>
                  <span className="flex items-center gap-2 whitespace-nowrap text-text-muted">
                    {r.modelName ?? r.modelId}
                    <EffortBadge effort={r.effort} />
                  </span>
                </td>
                <td className={cn('tnum font-mono text-[12.5px] whitespace-nowrap', over && 'text-destructive')}>
                  {formatDuration(r.durationSec)} / {r.timeLimitSec == null ? '—' : formatLimit(r.timeLimitSec)}
                </td>
                <td>
                  <StatusPill tone={platformTone(displayStatus)}>{PLATFORM_STATUS_LABEL[displayStatus]}</StatusPill>
                </td>
                <td className="tnum font-mono text-[12px] whitespace-nowrap text-text-dim">{formatDate(r.createdAt)}</td>
                <td>
                  <div className="flex items-center justify-end gap-1">
                    <a href={`/r/${r.publicId}`} target="_blank" rel="noreferrer" className="btn btn-ghost">
                      预览
                      <ArrowUpRight />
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
