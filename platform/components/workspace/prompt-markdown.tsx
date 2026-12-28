'use client'

import { useI18n } from '@/components/i18n/provider'
import Markdown from 'markdown-to-jsx/react'

export default function PromptMarkdown({ children }: { children: string }) {
  const { t } = useI18n()
  return (
    <div className="prompt-markdown">
      <Markdown
        options={{
          forceBlock: true,
          disableParsingRawHTML: true,
          disableAutoLink: true,
          // A preview must not fetch remote images or navigate away from the draft.
          overrides: {
            img: ({ alt }: { alt?: string }) => <span className="text-text-dim">{t('[图片：{alt}]', { alt: alt || t('未命名') })}</span>,
            a: ({ children }: { children?: React.ReactNode }) => <span className="text-brand">{children}</span>,
          },
        }}
      >
        {children}
      </Markdown>
    </div>
  )
}
