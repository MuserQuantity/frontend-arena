'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import type { ActionResult } from '@/app/actions/workspace'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { LedgerButton } from '@/components/form-bits'

type Variant = 'solid' | 'outline' | 'ghost' | 'danger'

function useRunAction() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const run = (action: () => Promise<ActionResult>, onSuccess?: () => void) =>
    startTransition(async () => {
      const res = await action()
      if (res.ok) {
        toast.success(res.message ?? '完成')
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
  confirmLabel = '确认',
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
  const { pending, run } = useRunAction()
  return (
    <>
      <LedgerButton type="button" variant={variant} className={className} onClick={() => setOpen(true)}>
        {children}
      </LedgerButton>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="border border-border bg-bg ring-0">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[15px] font-semibold text-text">{title}</AlertDialogTitle>
            <AlertDialogDescription className="text-[13px] text-text-muted">{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="border-border bg-surface">
            <LedgerButton type="button" onClick={() => setOpen(false)}>
              取消
            </LedgerButton>
            <LedgerButton
              type="button"
              variant={destructive ? 'danger' : 'solid'}
              disabled={pending}
              onClick={() => run(action, () => setOpen(false))}
            >
              {pending ? '处理中…' : confirmLabel}
            </LedgerButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
