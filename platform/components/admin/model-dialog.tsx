'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Pencil, Plus } from 'lucide-react'
import { saveModel } from '@/app/actions/admin'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LedgerButton } from '@/components/form-bits'
import { ModelFields, type ModelDraft } from './model-fields'

export function ModelDialog({ draft, mode }: { draft: ModelDraft; mode: 'create' | 'edit' }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  return (
    <>
      {mode === 'create' ? (
        <LedgerButton variant="solid" onClick={() => setOpen(true)}>
          <Plus />
          添加模型
        </LedgerButton>
      ) : (
        <LedgerButton variant="ghost" onClick={() => setOpen(true)} aria-label={`编辑 ${draft.name}`}>
          <Pencil />
          编辑
        </LedgerButton>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto border border-border bg-bg p-0 ring-0 sm:max-w-xl">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              fd.set('mode', mode)
              startTransition(async () => {
                const res = await saveModel(fd)
                if (res.ok) {
                  toast.success(res.message ?? '已保存')
                  setOpen(false)
                  router.refresh()
                } else toast.error(res.error)
              })
            }}
          >
            <DialogHeader className="gap-1 border-b border-border px-5 py-4">
              <span className="eyebrow">平台模型</span>
              <DialogTitle className="text-[17px] font-semibold text-text">
                {mode === 'create' ? '添加模型' : `编辑 ${draft.name}`}
              </DialogTitle>
            </DialogHeader>
            <div className="px-5 py-5">
              <ModelFields draft={draft} idEditable={mode === 'create'} />
            </div>
            <div className="flex justify-end gap-2 border-t border-border bg-surface px-5 py-3">
              <LedgerButton type="button" onClick={() => setOpen(false)}>
                取消
              </LedgerButton>
              <LedgerButton type="submit" variant="solid" disabled={pending}>
                {pending ? '保存中…' : '保存'}
              </LedgerButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
