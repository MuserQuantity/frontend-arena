'use client'

import { useState, useTransition } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { BookOpen, ChevronDown, Eye, Pencil, Plus, SquarePen } from 'lucide-react'
import type { ActionResult } from '@/app/actions/workspace'
import { MAX_HTML_BYTES, TIME_LIMIT_OPTIONS } from '@/lib/constants'
import { formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, DialogActions, Field, LedgerButton, Segmented, SelectInput } from '@/components/form-bits'
import { CategorySelect } from '@/components/category-select'

const PromptMarkdown = dynamic(() => import('./prompt-markdown'), {
  loading: () => <p className="text-text-dim">正在加载预览…</p>,
})

function PromptEditor({ initialBody = '' }: { initialBody?: string }) {
  const [body, setBody] = useState(() => initialBody.replace(/\r\n?/g, '\n'))
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  const preview = view === 'preview'
  const size = 'h-44 sm:h-[clamp(12rem,28dvh,20rem)]'

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="p-body" className="text-[13px] font-medium text-text">提示词正文</label>
        <Segmented
          label="正文显示方式"
          value={view}
          onChange={setView}
          options={[
            { value: 'edit', label: '编辑', icon: Pencil },
            { value: 'preview', label: '预览', icon: Eye },
          ]}
        />
      </div>
      {/* Keep the original Markdown in the form even when the preview is showing. */}
      <Textarea
        id="p-body"
        name="body"
        required={!preview}
        readOnly={preview}
        maxLength={20000}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className={cn(size, 'field-sizing-fixed resize-y font-mono leading-relaxed md:text-[13px]', preview && 'hidden')}
        placeholder={'## 任务\n设计一个可拖动时间轴的海边日落场景。\n\n## 要求\n- 天色和太阳位置随时间同步变化。\n- 只输出一个离线可运行的 HTML 文件。'}
      />
      {preview && (
        <div
          role="region"
          aria-label="Markdown 预览"
          tabIndex={0}
          className={cn('control scroll-slim overflow-auto py-3', size)}
        >
          {body.trim() ? (
            <PromptMarkdown>{body}</PromptMarkdown>
          ) : (
            <p className="grid h-full place-items-center text-[13px] text-text-dim">在「编辑」中输入正文后即可预览</p>
          )}
        </div>
      )}
      <div className="text-[12px] leading-relaxed text-text-dim">
        <span className="tnum float-right ml-2 font-mono">{body.length.toLocaleString('en-US')} / 20,000</span>
        <details className="group">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded text-text-muted hover:text-brand [&::-webkit-details-marker]:hidden">
            <BookOpen className="size-3.5" /> Markdown 与提交说明
            <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-text-muted marker:text-brand">
            <li>正文至少 10 个字符。可用 <code>## 标题</code>、<code>- 列表</code> 和 <code>**重点**</code> 排版，保存时保留原文。</li>
            <li>写清画面、交互和验收标准。执行时限指模型生成网页的用时，不是网页的运行时长。</li>
            <li>网页在离线沙箱中运行。请勿依赖 CDN、外部接口或密钥，也不要要求另交源码目录、截图或报告。</li>
          </ul>
        </details>
      </div>
    </div>
  )
}

export type PromptInitial = {
  id: number
  title: string
  summary: string
  body: string
  category: string
  timeLimitSec: number
}

export function PromptDialog({
  initial,
  action,
  defaultTimeLimitSec,
  maxTimeLimitSec,
  mode = 'personal',
}: {
  initial?: PromptInitial
  action: (fd: FormData) => Promise<ActionResult>
  defaultTimeLimitSec: number
  maxTimeLimitSec: number
  /** "platform" = admin publishing directly, no review checkbox */
  mode?: 'personal' | 'platform'
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const options = [...new Set([...TIME_LIMIT_OPTIONS, defaultTimeLimitSec, maxTimeLimitSec, initial?.timeLimitSec ?? 0])]
    .filter((s) => s > 0 && s <= maxTimeLimitSec)
    .sort((a, b) => a - b)
  const isEdit = Boolean(initial)

  return (
    <>
      {isEdit ? (
        <LedgerButton variant="ghost" onClick={() => setOpen(true)}>
          <Pencil />
          编辑
        </LedgerButton>
      ) : (
        <LedgerButton variant="solid" onClick={() => setOpen(true)}>
          <Plus />
          {mode === 'platform' ? '发布平台提示词' : '新建提示词'}
        </LedgerButton>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              startTransition(async () => {
                const res = await action(fd)
                if (res.ok) {
                  toast.success(res.message ?? '已保存')
                  setOpen(false)
                  router.refresh()
                } else toast.error(res.error)
              })
            }}
          >
            <DialogHeader icon={SquarePen}>
              <DialogTitle>{isEdit ? '编辑提示词' : mode === 'platform' ? '发布平台提示词' : '新建提示词'}</DialogTitle>
              <DialogDescription>
                请让模型只交付一个可离线运行的 HTML 文件（不超过 {MAX_HTML_BYTES / 1024 / 1024} MB），所有资源内嵌。
              </DialogDescription>
            </DialogHeader>
            <DialogBody className="gap-3 py-4 sm:gap-4 sm:py-6">
              {initial && <input type="hidden" name="id" value={initial.id} />}
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
                <Field label="标题" htmlFor="p-title">
                  <Input id="p-title" name="title" required maxLength={80} defaultValue={initial?.title} placeholder="例如：海边日落" />
                </Field>
                <Field label="一句话简介（选填）" htmlFor="p-summary">
                  <Input id="p-summary" name="summary" maxLength={200} defaultValue={initial?.summary} placeholder="简述场景或核心交互" />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
                <CategorySelect id="p-category" defaultValue={initial?.category} />
                <Field label="执行时限" htmlFor="p-limit" hint={`平台上限 ${formatLimit(maxTimeLimitSec)}`}>
                  <SelectInput
                    id="p-limit"
                    name="timeLimitSec"
                    defaultValue={String(initial?.timeLimitSec ?? defaultTimeLimitSec)}
                    options={options.map((s) => ({ value: String(s), label: formatLimit(s) }))}
                  />
                </Field>
              </div>
              <PromptEditor initialBody={initial?.body} />
              {mode === 'personal' && (
                <CheckboxRow
                  name="submitToPlatform"
                  label="保存后申请加入平台"
                  description="不勾选则仅自己可见。申请上架需至少 40 个字符，审核中及上架后不可编辑。"
                />
              )}
            </DialogBody>
            <DialogActions
              pending={pending}
              label={mode === 'platform' ? '发布' : '保存'}
              pendingLabel="保存中…"
              onCancel={() => setOpen(false)}
            />
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
