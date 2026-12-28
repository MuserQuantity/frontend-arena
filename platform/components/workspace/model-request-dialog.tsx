'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Boxes, Plus } from 'lucide-react'
import { requestModel } from '@/app/actions/workspace'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DialogActions, Field, LedgerButton } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'

export function ModelRequestDialog({ variant = 'solid' }: { variant?: 'solid' | 'outline' }) {
  const { t } = useI18n()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  return (
    <>
      <LedgerButton variant={variant} onClick={() => setOpen(true)}>
        <Plus />
        {t('申请新增模型')}
      </LedgerButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              startTransition(async () => {
                const res = await requestModel(fd)
                if (res.ok) {
                  toast.success(res.message ?? t('已提交'))
                  setOpen(false)
                  router.refresh()
                } else toast.error(res.error)
              })
            }}
          >
            <DialogHeader icon={Boxes}>
              <DialogTitle>{t('申请平台新增模型')}</DialogTitle>
              <DialogDescription>{t('AI 会先查重并预审，再由管理员确认模型信息后上线。')}</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <Field label={t('模型名称')} htmlFor="mr-name" hint={t('不含思考强度，强度在提交结果时单独填写。')}>
                <Input id="mr-name" name="name" required maxLength={60} placeholder={t('如 Qwen 3.5')} />
              </Field>
              <Field label={t('厂商')} htmlFor="mr-vendor">
                <Input id="mr-vendor" name="vendor" maxLength={40} placeholder={t('如 Alibaba')} />
              </Field>
              <Field label={t('参考链接')} htmlFor="mr-url">
                <Input id="mr-url" name="url" type="url" maxLength={300} placeholder="https://" />
              </Field>
              <Field label={t('申请说明')} htmlFor="mr-note">
                <Textarea id="mr-note" name="note" maxLength={500} placeholder={t('为什么希望加入这个模型？')} />
              </Field>
            </DialogBody>
            <DialogActions pending={pending} label={t('提交申请')} pendingLabel={t('提交中…')} onCancel={() => setOpen(false)} />
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
