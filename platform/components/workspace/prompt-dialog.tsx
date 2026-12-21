'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Pencil, Plus } from 'lucide-react'
import type { ActionResult } from '@/app/actions/workspace'
import { CATEGORIES, TIME_LIMIT_OPTIONS } from '@/lib/constants'
import { formatLimit } from '@/lib/format'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, Field, LedgerButton, NativeSelect } from '@/components/form-bits'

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
  const options = [...new Set([...TIME_LIMIT_OPTIONS, defaultTimeLimitSec, initial?.timeLimitSec ?? 0])]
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
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto border border-border bg-bg p-0 ring-0 sm:max-w-2xl">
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
            <DialogHeader className="gap-1 border-b border-border px-5 py-4">
              <span className="eyebrow">{mode === 'platform' ? '平台提示词' : '个人提示词'}</span>
              <DialogTitle className="text-[17px] font-semibold text-text">
                {isEdit ? '编辑提示词' : mode === 'platform' ? '发布平台提示词' : '新建提示词'}
              </DialogTitle>
              <DialogDescription className="text-[12.5px] text-text-dim">
                提示词要求模型输出一个可直接在浏览器打开的单文件 HTML。执行时限用于约束每次生成的耗时。
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-5 px-5 py-5">
              {initial && <input type="hidden" name="id" value={initial.id} />}
              <Field label="标题" htmlFor="p-title">
                <Input id="p-title" name="title" required maxLength={80} defaultValue={initial?.title} />
              </Field>
              <Field label="一句话简介" htmlFor="p-summary">
                <Input id="p-summary" name="summary" maxLength={200} defaultValue={initial?.summary} />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="分类" htmlFor="p-category">
                  <NativeSelect id="p-category" name="category" defaultValue={initial?.category ?? CATEGORIES[0]}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="执行时限" htmlFor="p-limit" hint={`平台上限 ${formatLimit(maxTimeLimitSec)}`}>
                  <NativeSelect
                    id="p-limit"
                    name="timeLimitSec"
                    defaultValue={String(initial?.timeLimitSec ?? defaultTimeLimitSec)}
                  >
                    {options.map((s) => (
                      <option key={s} value={s}>
                        {formatLimit(s)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
              <Field label="提示词正文" htmlFor="p-body">
                <Textarea
                  id="p-body"
                  name="body"
                  required
                  maxLength={20000}
                  defaultValue={initial?.body}
                  className="min-h-56 font-mono text-[12.5px] leading-relaxed"
                  placeholder={'请实现……\n\n要求：\n1. …\n2. 只输出一个 HTML 文件，所有代码内联。'}
                />
              </Field>
              {mode === 'personal' && (
                <CheckboxRow
                  name="submitToPlatform"
                  label="保存后申请加入平台"
                  description="提交后先经规则检查与 AI 审核，拿不准时交由管理员人工审核。审核中及上架后不可编辑。"
                />
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-border bg-surface px-5 py-3">
              <LedgerButton type="button" onClick={() => setOpen(false)}>
                取消
              </LedgerButton>
              <LedgerButton type="submit" variant="solid" disabled={pending}>
                {pending ? '保存中…' : mode === 'platform' ? '发布' : '保存'}
              </LedgerButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
