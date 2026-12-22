'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Pencil, Plus, SquarePen } from 'lucide-react'
import type { ActionResult } from '@/app/actions/workspace'
import { CATEGORIES, TIME_LIMIT_OPTIONS } from '@/lib/constants'
import { formatLimit } from '@/lib/format'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, DialogActions, Field, LedgerButton, SelectInput } from '@/components/form-bits'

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
                提示词要求模型输出一个可直接在浏览器打开的单文件 HTML。执行时限用于约束每次生成的耗时。
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              {initial && <input type="hidden" name="id" value={initial.id} />}
              <Field label="标题" htmlFor="p-title">
                <Input id="p-title" name="title" required maxLength={80} defaultValue={initial?.title} />
              </Field>
              <Field label="一句话简介" htmlFor="p-summary">
                <Input id="p-summary" name="summary" maxLength={200} defaultValue={initial?.summary} />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="分类" htmlFor="p-category">
                  <SelectInput
                    id="p-category"
                    name="category"
                    defaultValue={initial?.category ?? CATEGORIES[0]}
                    options={CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                </Field>
                <Field label="执行时限" htmlFor="p-limit" hint={`平台上限 ${formatLimit(maxTimeLimitSec)}`}>
                  <SelectInput
                    id="p-limit"
                    name="timeLimitSec"
                    defaultValue={String(initial?.timeLimitSec ?? defaultTimeLimitSec)}
                    options={options.map((s) => ({ value: String(s), label: formatLimit(s) }))}
                  />
                </Field>
              </div>
              <Field label="提示词正文" htmlFor="p-body">
                <Textarea
                  id="p-body"
                  name="body"
                  required
                  maxLength={20000}
                  defaultValue={initial?.body}
                  className="min-h-56 font-mono leading-relaxed md:text-[12.5px]"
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
