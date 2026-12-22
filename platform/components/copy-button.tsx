'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { LedgerButton } from '@/components/form-bits'

export function CopyButton({
  text,
  children = '复制',
  ...props
}: Omit<React.ComponentProps<typeof LedgerButton>, 'onClick'> & { text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error('无法访问剪贴板，请手动选中内容复制')
    }
  }

  return (
    <LedgerButton type="button" {...props} onClick={copy}>
      {copied ? <Check className="text-success" /> : <Copy />}
      {copied ? '已复制' : children}
    </LedgerButton>
  )
}
