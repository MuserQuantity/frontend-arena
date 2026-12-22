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

export function ModelRequestDialog({ variant = 'solid' }: { variant?: 'solid' | 'outline' }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  return (
    <>
      <LedgerButton variant={variant} onClick={() => setOpen(true)}>
        <Plus />
        申请新增模型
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
                  toast.success(res.message ?? '已提交')
                  setOpen(false)
                  router.refresh()
                } else toast.error(res.error)
              })
            }}
          >
            <DialogHeader icon={Boxes}>
              <DialogTitle>申请平台新增模型</DialogTitle>
              <DialogDescription>AI 会先查重并预审，再由管理员确认模型信息后上线。</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <Field label="模型名称" htmlFor="mr-name" hint="不含思考强度，强度在提交结果时单独填写。">
                <Input id="mr-name" name="name" required maxLength={60} placeholder="如 Qwen 3.5" />
              </Field>
              <Field label="厂商" htmlFor="mr-vendor">
                <Input id="mr-vendor" name="vendor" maxLength={40} placeholder="如 Alibaba" />
              </Field>
              <Field label="参考链接" htmlFor="mr-url">
                <Input id="mr-url" name="url" type="url" maxLength={300} placeholder="https://" />
              </Field>
              <Field label="申请说明" htmlFor="mr-note">
                <Textarea id="mr-note" name="note" maxLength={500} placeholder="为什么希望加入这个模型？" />
              </Field>
            </DialogBody>
            <DialogActions pending={pending} label="提交申请" pendingLabel="提交中…" onCancel={() => setOpen(false)} />
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
