'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { SlidersHorizontal } from 'lucide-react'
import { updatePromptMeta } from '@/app/actions/admin'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { DialogActions, Field, LedgerButton } from '@/components/form-bits'
import { CategorySelect } from '@/components/category-select'

export function PromptMetaDialog({
  prompt,
  maxTimeLimitSec,
}: {
  prompt: { id: number; title: string; sortOrder: number; timeLimitSec: number; category: string }
  maxTimeLimitSec: number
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
        <DialogContent className="sm:max-w-lg">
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
            <DialogHeader icon={SlidersHorizontal}>
              <DialogTitle>{prompt.title}</DialogTitle>
              <DialogDescription>平台提示词</DialogDescription>
            </DialogHeader>
            <DialogBody className="grid content-start sm:grid-cols-2">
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
                  max={Math.floor(maxTimeLimitSec / 60)}
                  step={1}
                  defaultValue={Math.round(prompt.timeLimitSec / 60)}
                  className="font-mono"
                />
              </Field>
              <CategorySelect id="pm-category" defaultValue={prompt.category} className="sm:col-span-2" />
            </DialogBody>
            <DialogActions pending={pending} label="保存" pendingLabel="保存中…" onCancel={() => setOpen(false)} />
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
