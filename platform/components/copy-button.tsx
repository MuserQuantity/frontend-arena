'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { LedgerButton } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'

export function CopyButton({
  text,
  children,
  ...props
}: Omit<React.ComponentProps<typeof LedgerButton>, 'onClick'> & { text: string }) {
  const [copied, setCopied] = useState(false)
  const { t } = useI18n()

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error(t('无法访问剪贴板，请手动选中内容复制'))
    }
  }

  return (
    <LedgerButton type="button" {...props} onClick={copy}>
      {copied ? <Check className="text-success" /> : <Copy />}
      {copied ? t('已复制') : (children ?? t('复制'))}
    </LedgerButton>
  )
}
