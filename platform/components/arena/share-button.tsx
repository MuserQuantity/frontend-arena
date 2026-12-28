'use client'

import { useState } from 'react'
import { Check, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { LedgerButton } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'

/** Shares a listed result's page: the system share sheet on touch devices, otherwise a copied link. */
export function ShareButton({
  id,
  title,
  children,
  ...props
}: Omit<React.ComponentProps<typeof LedgerButton>, 'id' | 'onClick'> & { id: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const { t } = useI18n()

  async function share() {
    const url = `${window.location.origin}/r/${id}`
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, url })
        return
      } catch (error) {
        // The visitor closed the share sheet. Any other failure falls back to copying.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success(t('已复制分享链接'))
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error(t('无法访问剪贴板，请直接复制浏览器地址栏链接'))
    }
  }

  return (
    <LedgerButton type="button" title={t('分享')} {...props} onClick={share}>
      {copied ? <Check className="size-4! text-success" /> : <Share2 className="size-4!" />}
      {children}
    </LedgerButton>
  )
}
