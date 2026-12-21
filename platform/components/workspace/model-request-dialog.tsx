'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { requestModel } from '@/app/actions/workspace'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, LedgerButton } from '@/components/form-bits'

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
        <DialogContent className="border border-border bg-bg p-0 ring-0 sm:max-w-md">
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
            <DialogHeader className="gap-1 border-b border-border px-5 py-4">
              <span className="eyebrow">模型申请</span>
              <DialogTitle className="text-[17px] font-semibold text-text">申请平台新增模型</DialogTitle>
              <DialogDescription className="text-[12.5px] text-text-dim">
                AI 会先查重并预审，再由管理员确认模型信息后上线。
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 px-5 py-5">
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
            </div>
            <div className="flex justify-end gap-2 border-t border-border bg-surface px-5 py-3">
              <LedgerButton type="button" onClick={() => setOpen(false)}>
                取消
              </LedgerButton>
              <LedgerButton type="submit" variant="solid" disabled={pending}>
                {pending ? '提交中…' : '提交申请'}
              </LedgerButton>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
