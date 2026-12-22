import Markdown from 'markdown-to-jsx/react'

export default function PromptMarkdown({ children }: { children: string }) {
  return (
    <div className="prompt-markdown">
      <Markdown
        options={{
          forceBlock: true,
          disableParsingRawHTML: true,
          disableAutoLink: true,
          // A preview must not fetch remote images or navigate away from the draft.
          overrides: {
            img: ({ alt }: { alt?: string }) => <span className="text-text-dim">[图片：{alt || '未命名'}]</span>,
            a: ({ children }: { children?: React.ReactNode }) => <span className="text-brand">{children}</span>,
          },
        }}
      >
        {children}
      </Markdown>
    </div>
  )
}
