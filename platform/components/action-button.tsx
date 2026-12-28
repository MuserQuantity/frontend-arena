'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AlertDialog } from '@base-ui/react/alert-dialog'
import { CircleQuestionMark, LoaderCircle, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import type { ActionResult } from '@/app/actions/workspace'
import { DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LedgerButton } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'

type Variant = 'solid' | 'outline' | 'ghost' | 'danger'

function useRunAction() {
  const { t } = useI18n()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const run = (action: () => Promise<ActionResult>, onSuccess?: () => void) =>
    startTransition(async () => {
      const res = await action()
      if (res.ok) {
        toast.success(res.message ?? t('完成'))
        onSuccess?.()
        router.refresh()
      } else {
        toast.error(res.error)
      }
    })
  return { pending, run }
}

export function ActionButton({
  action,
  children,
  variant = 'outline',
  className,
  title,
}: {
  action: () => Promise<ActionResult>
  children: React.ReactNode
  variant?: Variant
  className?: string
  title?: string
}) {
  const { pending, run } = useRunAction()
  return (
    <LedgerButton
      type="button"
      variant={variant}
      className={className}
      title={title}
      disabled={pending}
      onClick={() => run(action)}
    >
      {children}
    </LedgerButton>
  )
}

export function ConfirmAction({
  action,
  children,
  title,
  description,
  confirmLabel,
  variant = 'danger',
  destructive = true,
  className,
}: {
  action: () => Promise<ActionResult>
  children: React.ReactNode
  title: string
  description: string
  confirmLabel?: string
  variant?: Variant
  destructive?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const { t: translate } = useI18n()
  const { pending, run } = useRunAction()
  return (
    <>
      <LedgerButton type="button" variant={variant} className={className} onClick={() => setOpen(true)}>
        {children}
      </LedgerButton>
      <AlertDialog.Root open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader icon={destructive ? TriangleAlert : CircleQuestionMark} tone={destructive ? 'danger' : 'brand'}>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <LedgerButton type="button" onClick={() => setOpen(false)}>
              {translate('取消')}
            </LedgerButton>
            <LedgerButton
              type="button"
              variant={destructive ? 'danger' : 'solid'}
              disabled={pending}
              onClick={() => run(action, () => setOpen(false))}
            >
              {pending && <LoaderCircle className="animate-spin" />}
              {pending ? translate('处理中…') : (confirmLabel ?? translate('确认'))}
            </LedgerButton>
          </DialogFooter>
        </DialogContent>
      </AlertDialog.Root>
    </>
  )
}
