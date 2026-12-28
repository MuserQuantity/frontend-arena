'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Boxes, Pencil, Plus } from 'lucide-react'
import { saveModel } from '@/app/actions/admin'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DialogActions, LedgerButton } from '@/components/form-bits'
import { ModelFields, type ModelDraft } from './model-fields'
import { useI18n } from '@/components/i18n/provider'

export function ModelDialog({ draft, mode }: { draft: ModelDraft; mode: 'create' | 'edit' }) {
  const { t } = useI18n()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  return (
    <>
      {mode === 'create' ? (
        <LedgerButton variant="solid" onClick={() => setOpen(true)}>
          <Plus />
          {t('添加模型')}
        </LedgerButton>
      ) : (
        <LedgerButton variant="ghost" onClick={() => setOpen(true)} aria-label={t('编辑 {name}', { name: draft.name })}>
          <Pencil />
          {t('编辑')}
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
                  toast.success(res.message ?? t('已保存'))
                  setOpen(false)
                  router.refresh()
                } else toast.error(res.error)
              })
            }}
          >
            <DialogHeader icon={Boxes}>
              <DialogTitle>{mode === 'create' ? t('添加模型') : t('编辑 {name}', { name: draft.name })}</DialogTitle>
              <DialogDescription>{t('平台模型')}</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <ModelFields draft={draft} idEditable={mode === 'create'} />
            </DialogBody>
            <DialogActions pending={pending} label={t('保存')} pendingLabel={t('保存中…')} onCancel={() => setOpen(false)} />
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
