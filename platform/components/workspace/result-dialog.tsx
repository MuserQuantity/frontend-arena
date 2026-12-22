'use client'

import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { FileCode2, ImagePlus, Plus, Rocket, Upload, X } from 'lucide-react'
import { submitResult } from '@/app/actions/workspace'
import type { BoardModel, SubmitPrompt } from '@/lib/data'
import {
  EFFORTS,
  EFFORT_LABEL,
  getCategoryMeta,
  HARNESS_SUGGESTIONS,
  MAX_HTML_BYTES,
  MAX_THUMBNAIL_BYTES,
  PROVIDER_SUGGESTIONS,
} from '@/lib/constants'
import { formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, DialogActions, Field, LedgerButton, Segmented, SelectInput } from '@/components/form-bits'
import { SearchableSelect, SuggestInput, type SearchGroup, type SearchOption } from '@/components/searchable-select'
import { Meter, ModelIcon } from '@/components/ledger'

const THUMBNAIL_TYPES = ['image/png', 'image/jpeg', 'image/webp']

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
        <DialogContent className="sm:max-w-2xl">
          <ResultForm prompts={prompts} models={models} onDone={() => setOpen(false)} />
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
  const [minutes, setMinutes] = useState('')
  const [seconds, setSeconds] = useState('')

  const promptGroups = useMemo<SearchGroup<PromptOption>[]>(() => {
    const option = (p: SubmitPrompt): PromptOption => {
      const meta = getCategoryMeta(p.category)
      return {
        value: String(p.id),
        label: p.title,
        keywords: meta ? `${p.category} ${meta.group} ${meta.keywords}` : p.category,
        prompt: p,
      }
    }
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
      onSubmit={(e) => {
        e.preventDefault()
        if (!prompt) return toast.error('请选择提示词')
        if (!modelOption) return toast.error('请选择模型')
        const fd = new FormData(e.currentTarget)
        if (source === 'file') fd.delete('html')
        else fd.delete('file')
        // An unused file input still adds a nameless file, which reaches the server as an empty image named "undefined".
        const thumbnail = fd.get('thumbnail')
        if (thumbnail instanceof File && !thumbnail.name) fd.delete('thumbnail')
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
      <DialogHeader icon={Rocket}>
        <DialogTitle>提交模型结果</DialogTitle>
        <DialogDescription>上传模型针对该提示词一次性生成的单文件 HTML，并如实填写运行信息。</DialogDescription>
      </DialogHeader>

      <DialogBody>
        <div className="grid gap-5 sm:grid-cols-2">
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
                  <span className="text-[11.5px] text-text-dim">
                    {o.prompt.category} · 限时 {formatLimit(o.prompt.timeLimitSec)}
                  </span>
                </span>
              )}
            />
          </Field>

          <Field label="模型" htmlFor={`${ids}-model`} hint="没有找到？在模型页提交新增申请。">
            <SearchableSelect
              id={`${ids}-model`}
              name="modelId"
              groups={modelGroups}
              value={modelOption}
              onValueChange={setModelOption}
              placeholder="搜索模型或厂商"
              emptyText="没有匹配的模型"
              icon={modelOption && <ModelIcon model={modelOption.model} size={16} className="text-text" />}
              renderItem={(o) => (
                <span className="flex items-center gap-2.5">
                  <ModelIcon model={o.model} size={16} />
                  <span className="truncate">{o.label}</span>
                  {o.model.vendor && <span className="truncate text-[11.5px] text-text-dim">{o.model.vendor}</span>}
                </span>
              )}
            />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="思考强度" htmlFor={`${ids}-effort`}>
            <SelectInput
              id={`${ids}-effort`}
              name="effort"
              placeholder="选择"
              required
              options={EFFORTS.map((e) => ({ value: e, label: EFFORT_LABEL[e] }))}
            />
          </Field>
          <Field label="Harness" htmlFor={`${ids}-harness`}>
            <SuggestInput
              id={`${ids}-harness`}
              name="agent"
              suggestions={HARNESS_SUGGESTIONS}
              placeholder="如 Claude Code"
              maxLength={80}
            />
          </Field>
          <Field label="Provider" htmlFor={`${ids}-provider`}>
            <SuggestInput
              id={`${ids}-provider`}
              name="provider"
              suggestions={PROVIDER_SUGGESTIONS}
              placeholder="如 官方 API"
              maxLength={80}
            />
          </Field>
        </div>

        <Field
          label="生成时间"
          htmlFor={`${ids}-minutes`}
          hint={
            overLimit && (
              <span className="text-destructive">已超出提示词执行时限，提交平台时会被判定为不合格。</span>
            )
          }
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="control flex w-fit items-center gap-2 px-4">
              <TimePart
                id={`${ids}-minutes`}
                name="minutes"
                label="分钟"
                max={1440}
                value={minutes}
                onChange={setMinutes}
              />
              <span className="text-[13px] text-text-dim">分</span>
              <TimePart name="seconds" label="秒" max={59} value={seconds} onChange={setSeconds} />
              <span className="text-[13px] text-text-dim">秒</span>
            </div>
            {prompt && (
              <div className="flex min-w-44 flex-1 flex-col gap-2">
                <div className="tnum flex justify-between text-[12px] text-text-dim">
                  <span className={cn('font-mono', overLimit ? 'text-destructive' : 'text-text')}>
                    {formatDuration(total)}
                  </span>
                  <span>时限 {formatLimit(prompt.timeLimitSec)}</span>
                </div>
                <Meter share={total / prompt.timeLimitSec} tone={overLimit ? 'danger' : 'pending'} />
              </div>
            )}
          </div>
        </Field>

        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_216px]">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex h-[38px] items-center justify-between">
              <span className="text-[13px] font-medium text-text">生成结果</span>
              <Segmented
                label="提交方式"
                value={source}
                onChange={setSource}
                options={[
                  { value: 'file', label: '上传文件', icon: Upload },
                  { value: 'paste', label: '粘贴代码', icon: FileCode2 },
                ]}
              />
            </div>
            {source === 'file' ? (
              <FileZone
                name="file"
                label="HTML 文件"
                accept=".html,.htm,text/html"
                check={(file) => {
                  if (!/\.html?$/i.test(file.name) && file.type !== 'text/html') return '请选择 .html 文件'
                  if (file.size > MAX_HTML_BYTES) return 'HTML 文件不能超过 2 MB'
                }}
                className="h-[135px]"
              >
                {(picked) => (
                  <>
                    <span
                      className={cn(
                        'tile size-10 rounded-xl transition-transform duration-400 ease-spring group-data-over/zone:-translate-y-1 group-data-over/zone:scale-110',
                        picked && 'text-brand',
                      )}
                    >
                      {picked ? <FileCode2 className="size-[18px]" /> : <Upload className="size-[18px]" />}
                    </span>
                    <span className="mt-1 max-w-full truncate text-[13px] font-medium text-text">
                      {picked ? picked.file.name : '拖入 .html 文件，或点击选择'}
                    </span>
                    <span className="text-[12px] text-text-dim">
                      {picked
                        ? `${(picked.file.size / 1024).toFixed(1)} KB · 拖入或点击可更换`
                        : '单文件，最大 2 MB，资源需内联'}
                    </span>
                  </>
                )}
              </FileZone>
            ) : (
              <Textarea
                name="html"
                aria-label="HTML 代码"
                placeholder="<!doctype html>…"
                className="field-sizing-fixed h-[135px] resize-none font-mono leading-relaxed md:text-[12px]"
              />
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-2">
            <span className="flex h-[38px] items-center text-[13px] font-medium text-text">缩略图（可选）</span>
            <FileZone
              name="thumbnail"
              label="结果缩略图（可选）"
              accept={THUMBNAIL_TYPES.join()}
              check={(file) => {
                if (file.size > MAX_THUMBNAIL_BYTES || !THUMBNAIL_TYPES.includes(file.type))
                  return '请选择不超过 2 MB 的 PNG、JPEG 或 WebP 图片'
              }}
              className="aspect-[16/10] max-sm:w-54"
            >
              {(picked) =>
                picked ? (
                  <img src={picked.url} alt="缩略图预览" className="absolute inset-0 size-full object-cover" />
                ) : (
                  <>
                    <ImagePlus
                      className="size-5 text-text-dim transition-transform duration-400 ease-spring group-data-over/zone:-translate-y-1 group-data-over/zone:scale-110"
                      strokeWidth={1.7}
                    />
                    <span className="mt-1 text-[12.5px] text-text-muted">拖入或选择截图</span>
                    <span className="text-[11.5px] text-text-dim">PNG、JPEG、WebP · 2 MB</span>
                  </>
                )
              }
            </FileZone>
          </div>
          <p className="-mt-2.5 text-[12px] leading-relaxed text-text-dim sm:col-span-2">
            缩略图居中裁为 16:10，需为该结果的运行截图，上架前会核对。
          </p>
        </div>

        <Field label="备注" htmlFor={`${ids}-notes`}>
          <Input
            id={`${ids}-notes`}
            name="notes"
            placeholder="可选，上架后公开，请勿填写密钥等敏感信息"
            maxLength={1000}
          />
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
      </DialogBody>
      <DialogActions pending={pending} label="提交" pendingLabel="提交中…" onCancel={onDone} />
    </form>
  )
}

/** One number of the run time, drawn inside the shared time box. */
function TimePart({
  id,
  name,
  label,
  max,
  value,
  onChange,
}: {
  id?: string
  name: string
  label: string
  max: number
  value: string
  onChange: (value: string) => void
}) {
  return (
    <input
      id={id}
      name={name}
      type="number"
      min={0}
      max={max}
      inputMode="numeric"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="0"
      className="tnum w-9 [appearance:textfield] bg-transparent text-right font-mono outline-none placeholder:text-text-dim [&::-webkit-inner-spin-button]:appearance-none"
    />
  )
}

/** The file input covers the whole box, so clicks, drops and the keyboard all reach the native control. */
function FileZone({
  name,
  label,
  accept,
  check,
  className,
  children,
}: {
  name: string
  label: string
  accept: string
  /** Says why a file can't be used. */
  check: (file: File) => string | undefined
  className?: string
  children: (picked: { file: File; url: string } | null) => React.ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<{ file: File; url: string } | null>(null)
  const [over, setOver] = useState(false)
  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.url)
    },
    [picked],
  )

  function pick(file?: File) {
    const problem = file && check(file)
    if (problem) toast.error(problem)
    if (!file || problem) {
      if (input.current) input.current.value = ''
      setPicked(null)
    } else setPicked({ file, url: URL.createObjectURL(file) })
  }

  return (
    <div
      data-over={over || undefined}
      className={cn(
        'group/zone relative flex flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-border-strong bg-surface/70 px-4 text-center transition-[border-color,background-color,box-shadow] duration-200 hover:border-text-dim has-focus-visible:border-brand has-focus-visible:shadow-[0_0_0_4px_color-mix(in_oklab,var(--brand)_16%,transparent)] data-over:border-brand data-over:bg-brand/8',
        !picked && 'border-dashed',
        className,
      )}
    >
      {children(picked)}
      <input
        ref={input}
        type="file"
        name={name}
        accept={accept}
        aria-label={label}
        title=""
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => pick(e.target.files?.[0])}
        onDragEnter={() => setOver(true)}
        onDragLeave={() => setOver(false)}
        onDrop={() => setOver(false)}
      />
      {picked && (
        <button
          type="button"
          aria-label={`移除${label}`}
          title="移除"
          onClick={() => pick()}
          className="absolute top-2 right-2 grid size-7 place-items-center rounded-full border border-border bg-panel text-text-dim shadow-card transition-colors hover:text-text"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}
