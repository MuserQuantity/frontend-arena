"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { OrbitLines } from "@/components/orbit-lines"
import { useI18n } from "@/components/i18n/provider"

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
}) {
  const { t } = useI18n()
  return (
    <DialogPrimitive.Portal data-slot="dialog-portal">
      <DialogPrimitive.Backdrop data-slot="dialog-overlay" className="dialog-backdrop" />
      <DialogPrimitive.Popup data-slot="dialog-content" className={cn("dialog-surface", className)} {...props}>
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="absolute top-4 right-4 grid size-8 place-items-center rounded-full bg-panel/60 text-text-dim transition-[background-color,color,rotate] duration-300 ease-glide hover:rotate-90 hover:bg-surface-hover hover:text-text"
          >
            <XIcon className="size-4" />
            <span className="sr-only">{t('关闭')}</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

/** Icon, title and description over the orbit line art. */
function DialogHeader({
  icon: Icon,
  tone = "brand",
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { icon: LucideIcon; tone?: "brand" | "danger" }) {
  const color = tone === "danger" ? "text-destructive" : "text-brand"
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "relative isolate flex shrink-0 items-start gap-4 overflow-hidden border-b border-border py-5 pr-14 pl-6 has-[+[data-slot=dialog-footer]]:border-b-0 max-sm:pl-5",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-10 bg-[radial-gradient(90%_180%_at_100%_0%,currentColor,transparent_70%)] opacity-[0.09] dark:opacity-[0.14]",
          color
        )}
      />
      <OrbitLines className={cn("absolute top-0 right-0 -z-10 w-28 max-sm:w-20", color)} />
      <span className={cn("tile size-11 rounded-xl", tone === "danger" && color)}>
        <Icon className="size-5" strokeWidth={1.7} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 self-center">{children}</div>
    </div>
  )
}

/** The part that scrolls when a dialog is taller than the screen. */
function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "scroll-slim flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-6 py-6 max-sm:px-5",
        className
      )}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex shrink-0 justify-end gap-2 border-t border-border bg-surface/80 px-6 py-3.5 max-sm:px-5 max-sm:pb-[max(0.875rem,env(safe-area-inset-bottom))] [&_.btn]:h-9 [&_.btn]:px-4 max-sm:[&_.btn]:h-11 max-sm:[&_.btn]:flex-1",
        className
      )}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-[17px] leading-snug font-semibold tracking-[-0.01em] text-balance text-text", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-[13px] leading-relaxed text-pretty text-text-muted", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
}
