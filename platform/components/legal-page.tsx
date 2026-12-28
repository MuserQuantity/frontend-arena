import { PageIntro } from '@/components/ledger'
import type { LegalBlock, LegalDoc, LegalSectionText } from '@/lib/legal'
import type { Locale } from '@/lib/i18n/messages'

const linkClass = 'text-text underline decoration-border-strong underline-offset-4 hover:decoration-brand'

const URL_RE = /(https:\/\/[^\s，。；）)]+)/g

/** Renders paragraph text with bare URLs turned into links. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(URL_RE)
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('https://') ? (
          <a key={i} href={part} target="_blank" rel="noreferrer" className={linkClass}>
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </>
  )
}

function Blocks({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <>
      {blocks.map((block, i) =>
        block.type === 'ul' ? (
          <ul key={i} className="flex list-disc flex-col gap-1.5 pl-5 marker:text-text-dim">
            {block.items.map((item, j) => (
              <li key={j}>
                <RichText text={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <RichText text={block.text} />
          </p>
        ),
      )}
    </>
  )
}

function LanguageHalf({ id, label, intro, sections }: { id: string; label: string; intro: string; sections: LegalSectionText[] }) {
  return (
    <section id={id} lang={id === 'zh' ? 'zh-CN' : 'en'} className="scroll-mt-[calc(var(--topbar-h)+20px)]">
      <h2 className="border-b border-border pb-3 text-[13px] font-medium tracking-[0.08em] text-text-dim uppercase">
        {label}
      </h2>
      <div className="flex max-w-[76ch] flex-col gap-9 py-9 text-[13.5px] leading-[1.85] text-text-muted">
        <p className="text-pretty">{intro}</p>
        {sections.map((section) => (
          <section key={section.heading} className="flex flex-col gap-3.5">
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-text">{section.heading}</h3>
            <Blocks blocks={section.blocks} />
          </section>
        ))}
      </div>
    </section>
  )
}

export function LegalDocView({ doc, locale = 'zh' }: { doc: LegalDoc; locale?: Locale }) {
  const englishFirst = locale === 'en'
  const title = englishFirst ? doc.titleEn : doc.title
  const otherTitle = englishFirst ? doc.title : doc.titleEn
  const updated = `${otherTitle} · ${englishFirst ? 'Last updated' : '最近更新'} ${doc.updatedAt}`
  const zhHalf = <LanguageHalf id="zh" label="中文" intro={doc.intro.zh} sections={doc.sections.map((s) => s.zh)} />
  const enHalf = <LanguageHalf id="en" label="English" intro={doc.intro.en} sections={doc.sections.map((s) => s.en)} />

  return (
    <>
      <PageIntro title={title} description={updated}>
        <nav className="flex items-center gap-3 text-[13px] text-text-muted">
          {englishFirst ? (
            <>
              <a href="#en" className={linkClass}>
                English
              </a>
              <span aria-hidden className="text-border-strong">
                ·
              </span>
              <a href="#zh" className={linkClass}>
                中文
              </a>
            </>
          ) : (
            <>
              <a href="#zh" className={linkClass}>
                中文
              </a>
              <span aria-hidden className="text-border-strong">
                ·
              </span>
              <a href="#en" className={linkClass}>
                English
              </a>
            </>
          )}
        </nav>
      </PageIntro>
      <div className="mb-16 flex flex-col gap-4">
        {englishFirst ? (
          <>
            {enHalf}
            {zhHalf}
          </>
        ) : (
          <>
            {zhHalf}
            {enHalf}
          </>
        )}
      </div>
    </>
  )
}
