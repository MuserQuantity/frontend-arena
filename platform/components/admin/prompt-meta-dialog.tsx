'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { SlidersHorizontal } from 'lucide-react'
import { updatePromptMeta } from '@/app/actions/admin'
import { CATEGORIES } from '@/lib/constants'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field, LedgerButton, NativeSelect } from '@/components/form-bits'

export function PromptMetaDialog({
  prompt,
}: {
  prompt: { id: number; title: string; sortOrder: number; timeLimitSec: number; category: string }
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  return (
    <>
      <LedgerButton
        variant="ghost"
        className="max-sm:size-10 max-sm:px-0"
        onClick={() => setOpen(true)}
        aria-label={`调整 ${prompt.title}`}
      >
        <SlidersHorizontal />
        <span className="max-sm:sr-only">调整</span>
      </LedgerButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border border-border bg-bg p-0 ring-0 sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              // Editing the time limit or category must not undo another admin's drag.
              if (Number(fd.get('sortOrder')) === prompt.sortOrder) fd.delete('sortOrder')
              const minutes = Number(fd.get('timeLimitMin'))
              fd.set('timeLimitSec', String(Math.round(minutes * 60)))
              startTransition(async () => {
                const res = await updatePromptMeta(prompt.id, fd)
                if (res.ok) {
                  toast.success(res.message ?? '已保存')
                  setOpen(false)
                  router.refresh()
                } else toast.error(res.error)
              })
            }}
          >
            <DialogHeader className="gap-1 border-b border-border px-5 py-4">
              <span className="eyebrow">平台提示词</span>
              <DialogTitle className="text-[16px] font-semibold text-text">{prompt.title}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
              <Field label="排序值" htmlFor="pm-sort" hint="越小越靠前，拖动后按 10 递增">
                <Input
                  id="pm-sort"
                  name="sortOrder"
                  type="number"
                  min={0}
                  max={100000}
                  required
                  defaultValue={prompt.sortOrder}
                  className="font-mono"
                />
              </Field>
              <Field label="执行时限（分钟）" htmlFor="pm-limit">
                <Input
                  id="pm-limit"
                  name="timeLimitMin"
                  type="number"
                  min={1}
                  max={240}
                  step={1}
                  defaultValue={Math.round(prompt.timeLimitSec / 60)}
                  className="font-mono"
                />
              </Field>
              <Field label="分类" htmlFor="pm-category" className="sm:col-span-2">
                <NativeSelect id="pm-category" name="category" defaultValue={prompt.category}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <div className="flex justify-end gap-2 border-t border-border bg-surface px-5 py-3">
              <LedgerButton type="button" onClick={() => setOpen(false)}>
                取消
              </LedgerButton>
              <LedgerButton type="submit" variant="solid" disabled={pending}>
                保存
              </LedgerButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
