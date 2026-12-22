"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-[18px] text-success" />
        ),
        info: (
          <InfoIcon className="size-[18px] text-brand" />
        ),
        warning: (
          <TriangleAlertIcon className="size-[18px] text-warning" />
        ),
        error: (
          <OctagonXIcon className="size-[18px] text-destructive" />
        ),
        loading: (
          <Loader2Icon className="size-[18px] animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--panel)",
          "--normal-text": "var(--text)",
          "--normal-border": "var(--border-strong)",
          "--border-radius": "14px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "gap-3! text-[13px]! font-medium! shadow-pop!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
