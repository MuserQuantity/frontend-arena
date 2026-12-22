'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { LedgerButton, Segmented } from '@/components/form-bits'

export function CodeSample({ label, code, python }: { label: string; code: string; python?: string }) {
  const [language, setLanguage] = useState<'curl' | 'python'>('curl')
  const [copied, setCopied] = useState(false)
  const text = language === 'python' && python ? python : code

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error('无法访问剪贴板，请手动选中代码复制')
    }
  }

  return (
    <div className="panel min-w-0 overflow-hidden">
      <div className="flex h-12 items-center justify-between gap-3 border-b border-border bg-surface/70 pr-2 pl-4">
        <span className="truncate font-mono text-[12px] text-text-muted">{label}</span>
        <div className="flex shrink-0 items-center gap-1">
          {python && (
            <Segmented
              label={`${label}示例语言`}
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'curl', label: 'cURL' },
                { value: 'python', label: 'Python' },
              ]}
            />
          )}
          <LedgerButton variant="ghost" className="px-2" aria-label={`复制${label}`} onClick={copy}>
            {copied ? <Check className="text-success" /> : <Copy />}
            {copied ? '已复制' : '复制'}
          </LedgerButton>
        </div>
      </div>
      <pre
        aria-label={label}
        tabIndex={0}
        className="scroll-slim overflow-x-auto p-4 font-mono text-[12px] leading-[1.8] text-text outline-offset-[-2px] sm:text-[12.5px]"
      >
        <code>{text}</code>
      </pre>
    </div>
  )
}
