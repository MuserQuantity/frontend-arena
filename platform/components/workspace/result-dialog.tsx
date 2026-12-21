'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Clock, FileCode2, Upload } from 'lucide-react'
import { submitResult } from '@/app/actions/workspace'
import type { BoardModel } from '@/lib/data'
import { formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, Field, LedgerButton, NativeSelect } from '@/components/form-bits'

export type ResultDialogTarget = {
  promptId: number
  promptTitle: string
  timeLimitSec: number
  listed: boolean
  modelId?: string
}

export function ResultDialog({
  target,
  models,
  defaultSubmitToPlatform,
  onOpenChange,
}: {
  target: ResultDialogTarget | null
  models: BoardModel[]
  defaultSubmitToPlatform: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto border border-border bg-bg p-0 ring-0 sm:max-w-xl">
        {target && (
          <ResultForm
            key={`${target.promptId}-${target.modelId ?? ''}`}
            target={target}
            models={models}
            defaultSubmitToPlatform={defaultSubmitToPlatform && target.listed}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ResultForm({
  target,
  models,
  defaultSubmitToPlatform,
  onDone,
}: {
  target: ResultDialogTarget
  models: BoardModel[]
  defaultSubmitToPlatform: boolean
  onDone: () => void
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [source, setSource] = useState<'file' | 'paste'>('file')
  const [fileName, setFileName] = useState('')
  const [minutes, setMinutes] = useState('')
  const [seconds, setSeconds] = useState('')
  const total = (Number(minutes) || 0) * 60 + (Number(seconds) || 0)
  const overLimit = total > target.timeLimitSec

  return (
    <form
      className="flex flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        if (source === 'file') fd.delete('html')
        else fd.delete('file')
        startTransition(async () => {
          const res = await submitResult(fd)
          if (res.ok) {
            toast.success(res.message ?? '已提交')
            onDone()
            router.refresh()
          } else {
            toast.error(res.error)
          }
        })
      }}
    >
      <DialogHeader className="gap-1 border-b border-border px-5 py-4">
        <span className="eyebrow">提交结果</span>
        <DialogTitle className="text-[17px] font-semibold tracking-[-0.01em] text-text">{target.promptTitle}</DialogTitle>
        <DialogDescription className="text-[12.5px] text-text-dim">
          上传模型针对该提示词一次性生成的单文件 HTML，并如实填写执行用时。
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-5 px-5 py-5">
        <input type="hidden" name="promptId" value={target.promptId} />

        <Field label="模型" htmlFor="result-model" hint="模型由平台统一提供。没有找到？在模型页提交新增申请。">
          <NativeSelect id="result-model" name="modelId" defaultValue={target.modelId ?? ''} required>
            <option value="" disabled>
              选择模型
            </option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.vendor ? ` · ${m.vendor}` : ''}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="eyebrow text-text-muted">生成结果</span>
            <div role="tablist" aria-label="提交方式" className="flex">
              {(
                [
                  ['file', '上传文件', Upload],
                  ['paste', '粘贴代码', FileCode2],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={source === key}
                  onClick={() => setSource(key)}
                  className={cn(
                    'inline-flex h-7 items-center gap-1 border border-border px-2.5 font-mono text-[11px] tracking-[0.06em] transition-colors [&:not(:first-child)]:border-l-0',
                    source === key ? 'bg-text text-bg' : 'text-text-dim hover:text-text',
                  )}
                >
                  <Icon className="h-3 w-3" />
                  {label}
                </button>
              ))}
            </div>
          </div>
          {source === 'file' ? (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-border-strong bg-surface px-4 py-8 text-center transition-colors hover:border-text-dim">
              <Upload className="h-5 w-5 text-text-dim" />
              <span className="text-[13px] text-text">{fileName || '选择 .html 文件'}</span>
              <span className="font-mono text-[11px] text-text-dim">单文件，最大 2 MB，资源需内联</span>
              <input
                type="file"
                name="file"
                accept=".html,.htm,text/html"
                className="sr-only"
                onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
              />
            </label>
          ) : (
            <Textarea
              name="html"
              aria-label="HTML 代码"
              placeholder="<!doctype html>…"
              className="min-h-40 font-mono text-[12px]"
            />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="eyebrow text-text-muted">执行时间</span>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              name="minutes"
              type="number"
              min={0}
              max={1440}
              inputMode="numeric"
              aria-label="分钟"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="tnum h-9 w-20 font-mono"
              placeholder="0"
            />
            <span className="font-mono text-[12px] text-text-dim">分</span>
            <Input
              name="seconds"
              type="number"
              min={0}
              max={59}
              inputMode="numeric"
              aria-label="秒"
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
              className="tnum h-9 w-20 font-mono"
              placeholder="0"
            />
            <span className="font-mono text-[12px] text-text-dim">秒</span>
            <span
              className={cn(
                'ml-auto inline-flex items-center gap-1 font-mono text-[11.5px]',
                overLimit ? 'text-destructive' : 'text-text-dim',
              )}
            >
              <Clock className="h-3 w-3" />
              {formatDuration(total)} / 时限 {formatLimit(target.timeLimitSec)}
            </span>
          </div>
          {overLimit && (
            <p className="text-[12px] text-destructive">已超出提示词执行时限，提交平台时会被判定为不合格。</p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="执行环境 / Agent" htmlFor="result-agent">
            <Input id="result-agent" name="agent" placeholder="如 Claude Code、Codex、网页版" maxLength={80} />
          </Field>
          <Field label="备注" htmlFor="result-notes">
            <Input id="result-notes" name="notes" placeholder="可选" maxLength={1000} />
          </Field>
        </div>

        <CheckboxRow
          name="submitToPlatform"
          label="同时提交到平台审核"
          description={
            target.listed
              ? '规则检查 + AI 审核，拿不准时交由管理员人工审核，通过后在平台展示。'
              : '个人提示词的结果仅保存在个人空间。提示词上架后可再申请。'
          }
          defaultChecked={defaultSubmitToPlatform}
          disabled={!target.listed}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-border bg-surface px-5 py-3">
        <LedgerButton type="button" onClick={onDone}>
          取消
        </LedgerButton>
        <LedgerButton type="submit" variant="solid" disabled={pending}>
          {pending ? '提交中…' : '提交'}
        </LedgerButton>
      </div>
    </form>
  )
}
