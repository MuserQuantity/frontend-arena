'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Boxes, Pencil, Plus } from 'lucide-react'
import { saveModel } from '@/app/actions/admin'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DialogActions, LedgerButton } from '@/components/form-bits'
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
        <DialogContent className="sm:max-w-xl">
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
            <DialogHeader icon={Boxes}>
              <DialogTitle>{mode === 'create' ? '添加模型' : `编辑 ${draft.name}`}</DialogTitle>
              <DialogDescription>平台模型</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <ModelFields draft={draft} idEditable={mode === 'create'} />
            </DialogBody>
            <DialogActions pending={pending} label="保存" pendingLabel="保存中…" onCancel={() => setOpen(false)} />
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
