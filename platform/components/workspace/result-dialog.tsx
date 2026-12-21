'use client'

import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Clock, FileCode2, Plus, Upload } from 'lucide-react'
import { submitResult } from '@/app/actions/workspace'
import type { BoardModel, SubmitPrompt } from '@/lib/data'
import { EFFORTS, EFFORT_LABEL, HARNESS_SUGGESTIONS, MAX_THUMBNAIL_BYTES, PROVIDER_SUGGESTIONS } from '@/lib/constants'
import { formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, Field, LedgerButton, NativeSelect } from '@/components/form-bits'
import { SearchableSelect, type SearchGroup, type SearchOption } from '@/components/searchable-select'
import { ModelIcon } from '@/components/ledger'

type PromptOption = SearchOption & { prompt: SubmitPrompt }
type ModelOption = SearchOption & { model: BoardModel }

/** "提交结果" button and dialog: pick a prompt and a model by keyword, then upload. */
export function SubmitResultDialog({
  prompts,
  models,
  variant = 'solid',
}: {
  prompts: SubmitPrompt[]
  models: BoardModel[]
  variant?: 'solid' | 'outline'
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <LedgerButton variant={variant} onClick={() => setOpen(true)}>
        <Plus />
        提交结果
      </LedgerButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto border border-border bg-bg p-0 ring-0 sm:max-w-xl">
          {open && <ResultForm prompts={prompts} models={models} onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

function ResultForm({
  prompts,
  models,
  onDone,
}: {
  prompts: SubmitPrompt[]
  models: BoardModel[]
  onDone: () => void
}) {
  const router = useRouter()
  const ids = useId()
  const [pending, startTransition] = useTransition()
  const [promptOption, setPromptOption] = useState<PromptOption | null>(null)
  const [modelOption, setModelOption] = useState<ModelOption | null>(null)
  const [source, setSource] = useState<'file' | 'paste'>('file')
  const [fileName, setFileName] = useState('')
  const [minutes, setMinutes] = useState('')
  const [seconds, setSeconds] = useState('')

  const promptGroups = useMemo<SearchGroup<PromptOption>[]>(() => {
    const option = (p: SubmitPrompt): PromptOption => ({
      value: String(p.id),
      label: p.title,
      keywords: p.category,
      prompt: p,
    })
    return [
      { value: '平台提示词', items: prompts.filter((p) => p.listed).map(option) },
      { value: '我的提示词（未上架）', items: prompts.filter((p) => !p.listed).map(option) },
    ]
  }, [prompts])
  const modelGroups = useMemo<SearchGroup<ModelOption>[]>(
    () => [
      {
        value: '模型',
        items: models.map((m) => ({ value: m.id, label: m.name, keywords: `${m.vendor} ${m.id}`, model: m })),
      },
    ],
    [models],
  )

  const prompt = promptOption?.prompt
  const listed = Boolean(prompt?.listed)
  const total = (Number(minutes) || 0) * 60 + (Number(seconds) || 0)
  const overLimit = prompt ? total > prompt.timeLimitSec : false

  return (
    <form
      className="flex flex-col"
      onSubmit={(e) => {
        e.preventDefault()
        if (!prompt) return toast.error('请选择提示词')
        if (!modelOption) return toast.error('请选择模型')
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
        <DialogTitle className="text-[17px] font-semibold tracking-[-0.01em] text-text">为提示词提交模型结果</DialogTitle>
        <DialogDescription className="text-[12.5px] text-text-dim">
          上传模型针对该提示词一次性生成的单文件 HTML，并如实填写运行信息。
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-5 px-5 py-5">
        <Field
          label="提示词"
          htmlFor={`${ids}-prompt`}
          hint={prompt ? `${prompt.category} · 限时 ${formatLimit(prompt.timeLimitSec)}` : '输入关键词筛选标题或分类'}
        >
          <SearchableSelect
            id={`${ids}-prompt`}
            name="promptId"
            groups={promptGroups}
            value={promptOption}
            onValueChange={setPromptOption}
            placeholder="搜索提示词"
            emptyText="没有匹配的提示词"
            renderItem={(o) => (
              <span className="flex flex-col gap-0.5">
                <span className="truncate">{o.label}</span>
                <span className="font-mono text-[11px] text-text-dim">
                  {o.prompt.category} · 限时 {formatLimit(o.prompt.timeLimitSec)}
                </span>
              </span>
            )}
          />
        </Field>

        <Field label="模型" htmlFor={`${ids}-model`} hint="模型由平台统一提供。没有找到？在模型页提交新增申请。">
          <SearchableSelect
            id={`${ids}-model`}
            name="modelId"
            groups={modelGroups}
            value={modelOption}
            onValueChange={setModelOption}
            placeholder="搜索模型或厂商"
            emptyText="没有匹配的模型"
            renderItem={(o) => (
              <span className="flex items-center gap-2">
                <ModelIcon model={o.model} size={14} />
                <span className="truncate">{o.label}</span>
                {o.model.vendor && <span className="font-mono text-[11px] text-text-dim">{o.model.vendor}</span>}
                <span className="ml-auto hidden font-mono text-[11px] text-text-dim sm:inline">{o.model.releaseDate}</span>
              </span>
            )}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="思考强度" htmlFor={`${ids}-effort`}>
            <NativeSelect id={`${ids}-effort`} name="effort" defaultValue="" required>
              <option value="" disabled>
                选择
              </option>
              {EFFORTS.map((e) => (
                <option key={e} value={e}>
                  {EFFORT_LABEL[e]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Harness" htmlFor={`${ids}-harness`}>
            <Input
              id={`${ids}-harness`}
              name="agent"
              list={`${ids}-harness-list`}
              placeholder="如 Claude Code"
              maxLength={80}
              required
            />
            <datalist id={`${ids}-harness-list`}>
              {HARNESS_SUGGESTIONS.map((h) => (
                <option key={h} value={h} />
              ))}
            </datalist>
          </Field>
          <Field label="Provider" htmlFor={`${ids}-provider`}>
            <Input
              id={`${ids}-provider`}
              name="provider"
              list={`${ids}-provider-list`}
              placeholder="如 官方 API"
              maxLength={80}
              required
            />
            <datalist id={`${ids}-provider-list`}>
              {PROVIDER_SUGGESTIONS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </Field>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="eyebrow text-text-muted">生成时间</span>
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
            {prompt && (
              <span
                className={cn(
                  'ml-auto inline-flex items-center gap-1 font-mono text-[11.5px]',
                  overLimit ? 'text-destructive' : 'text-text-dim',
                )}
              >
                <Clock className="h-3 w-3" />
                {formatDuration(total)} / 时限 {formatLimit(prompt.timeLimitSec)}
              </span>
            )}
          </div>
          {overLimit && (
            <p className="text-[12px] text-destructive">已超出提示词执行时限，提交平台时会被判定为不合格。</p>
          )}
        </div>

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
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-border-strong bg-surface px-4 py-6 text-center transition-colors hover:border-text-dim">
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

        <ThumbnailField />
        <Field label="备注" htmlFor={`${ids}-notes`}>
          <Input id={`${ids}-notes`} name="notes" placeholder="可选，上架后公开，请勿填写密钥等敏感信息" maxLength={1000} />
        </Field>

        <CheckboxRow
          key={listed ? 'listed' : 'personal'}
          name="submitToPlatform"
          label="同时提交到平台审核"
          description={
            !prompt || listed
              ? '规则检查 + AI 审核，拿不准时交由管理员人工审核，通过后在平台展示。'
              : '个人提示词的结果仅保存在个人空间。提示词上架后可再申请。'
          }
          defaultChecked={listed}
          disabled={!listed}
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

function ThumbnailField() {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])

  return (
    <Field label="结果缩略图（可选）" htmlFor={id} hint="PNG、JPEG 或 WebP，不超过 2 MB。居中裁为 16:10，上架前由管理员核对。">
      <div className="flex items-center gap-3">
        {url && <img src={url} alt="缩略图预览" className="aspect-[16/10] w-24 shrink-0 border border-border object-cover" />}
        <Input
          ref={input}
          id={id}
          type="file"
          name="thumbnail"
          accept="image/png,image/jpeg,image/webp"
          className="min-w-0 flex-1 cursor-pointer text-xs"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file && (file.size > MAX_THUMBNAIL_BYTES || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))) {
              event.target.value = ''
              setUrl('')
              toast.error('请选择不超过 2 MB 的 PNG、JPEG 或 WebP 图片')
              return
            }
            setUrl(file ? URL.createObjectURL(file) : '')
          }}
        />
        {url && (
          <LedgerButton type="button" variant="ghost" onClick={() => {
            if (input.current) input.current.value = ''
            setUrl('')
          }}>
            移除
          </LedgerButton>
        )}
      </div>
    </Field>
  )
}
