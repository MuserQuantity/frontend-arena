'use client'

import { useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { LedgerButton } from '@/components/form-bits'

export function CodeSample({ label, code, python }: { label: string; code: string; python?: string }) {
  const [usePython, setUsePython] = useState(false)
  const text = usePython && python ? python : code

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('已复制到剪贴板')
    } catch {
      toast.error('无法访问剪贴板，请手动选中代码复制')
    }
  }

  return (
    <div className="min-w-0 border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-3">
        {python ? (
          <div role="group" aria-label={`${label}示例语言`} className="flex gap-4">
            {['cURL', 'Python'].map((language) => (
              <button
                key={language}
                type="button"
                aria-pressed={usePython === (language === 'Python')}
                onClick={() => setUsePython(language === 'Python')}
                className="-mb-px h-10 border-b border-transparent font-mono text-xs text-text-muted hover:text-text aria-pressed:border-brand aria-pressed:text-text"
              >
                {language}
              </button>
            ))}
          </div>
        ) : (
          <span className="flex h-10 items-center font-mono text-[11px] text-text-muted">{label}</span>
        )}
        <LedgerButton variant="ghost" className="-mr-2 px-2 text-text-muted" aria-label={`复制${label}`} onClick={copy}>
          <Copy /> 复制
        </LedgerButton>
      </div>
      <pre
        aria-label={label}
        tabIndex={0}
        className="overflow-x-auto p-3 font-mono text-[12px] leading-[1.8] text-text sm:p-4 sm:text-[12.5px]"
      >
        <code>{text}</code>
      </pre>
    </div>
  )
}
