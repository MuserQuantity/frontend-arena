'use client'

import { useState } from 'react'
import { CopyButton } from '@/components/copy-button'
import { useI18n } from '@/components/i18n/provider'
import { Segmented } from '@/components/form-bits'

export function CodeSample({ label, code, python }: { label: string; code: string; python?: string }) {
  const [language, setLanguage] = useState<'curl' | 'python'>('curl')
  const { t } = useI18n()
  const text = language === 'python' && python ? python : code

  return (
    <div className="panel min-w-0 overflow-hidden">
      <div className="flex h-12 items-center justify-between gap-3 border-b border-border bg-surface/70 pr-2 pl-4">
        <span className="truncate font-mono text-[12px] text-text-muted">{label}</span>
        <div className="flex shrink-0 items-center gap-1">
          {python && (
            <Segmented
              label={t('{label}示例语言', { label })}
              value={language}
              onChange={setLanguage}
              options={[
                { value: 'curl', label: 'cURL' },
                { value: 'python', label: 'Python' },
              ]}
            />
          )}
          <CopyButton variant="ghost" className="px-2" aria-label={t('复制{label}', { label })} text={text} />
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
