import { describe, expect, it } from 'vitest'
import { CONTACT_URL, LEGAL_DOCS, PRIVACY, TERMS, legalText, type LegalDoc } from '@/lib/legal'

const docs: [string, LegalDoc][] = [
  ['privacy', PRIVACY],
  ['terms', TERMS],
]

describe('legal documents', () => {
  it('expose the docs for their routes', () => {
    expect(PRIVACY.slug).toBe('/privacy')
    expect(TERMS.slug).toBe('/terms')
    expect(LEGAL_DOCS.privacy).toBe(PRIVACY)
    expect(LEGAL_DOCS.terms).toBe(TERMS)
  })

  it.each(docs)('%s: every section exists in both languages with parallel blocks', (_name, doc) => {
    expect(doc.sections.length).toBeGreaterThanOrEqual(8)
    for (const section of doc.sections) {
      expect(section.zh.heading.trim()).not.toBe('')
      expect(section.en.heading.trim()).not.toBe('')
      expect(section.zh.blocks.length).toBeGreaterThan(0)
      // The two language halves must carry the same structure so neither drifts.
      expect(section.en.blocks.length).toBe(section.zh.blocks.length)
      for (const [i, block] of section.zh.blocks.entries()) {
        expect(section.en.blocks[i].type).toBe(block.type)
        if (block.type === 'ul') {
          expect((section.en.blocks[i] as typeof block).items.length).toBe(block.items.length)
        }
      }
    }
  })

  it.each(docs)('%s: has an ISO update date and no placeholder text', (_name, doc) => {
    expect(doc.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    for (const lang of ['zh', 'en'] as const) {
      const text = legalText(doc, lang)
      expect(text).not.toMatch(/TODO|TBD|待定|占位|example\.com|lorem/i)
      expect(text).not.toMatch(/【[^】]*】/) // no editorial fill-in brackets
    }
  })

  it.each(docs)('%s: links to a real contact channel in both languages', (_name, doc) => {
    expect(CONTACT_URL).toBe('https://github.com/MuserQuantity/frontend-arena/issues')
    for (const lang of ['zh', 'en'] as const) {
      expect(legalText(doc, lang)).toContain(CONTACT_URL)
    }
  })

  it('privacy: discloses everything the code collects, stores and shares', () => {
    const zh = legalText(PRIVACY, 'zh')
    const en = legalText(PRIVACY, 'en').toLowerCase()
    // Collected: email, optional Google profile, hashed sign-in codes, session IP/user agent,
    // submitted content, encrypted API keys, Turnstile bot check.
    for (const term of ['邮箱', 'Google', '验证码', '散列', 'IP', 'User-Agent', 'Cookie', 'API Key', '缩略图', 'Turnstile']) {
      expect(zh).toContain(term)
    }
    for (const term of ['email', 'google', 'hash', 'ip address', 'user agent', 'cookie', 'api key', 'thumbnail', 'turnstile']) {
      expect(en).toContain(term)
    }
    // Implementation facts that must not drift: codes expire in 5 minutes, sessions in 7 days,
    // and the owner can reveal/copy their stored API key at any time (revealApiKey in
    // app/actions/api-key.ts) — it is NOT shown only once at creation.
    expect(zh).toContain('5 分钟')
    expect(zh).toContain('7 天')
    expect(en).toContain('5 minutes')
    expect(en).toContain('7 days')
    expect(zh).toContain('随时在工作台查看、复制')
    expect(en).toContain('reveal and copy the full key in your workspace at any time')
    expect(zh).not.toContain('只在')
    expect(en.toLowerCase()).not.toContain('shown once')
  })

  it('privacy: names every third party that processes data', () => {
    const zh = legalText(PRIVACY, 'zh')
    const en = legalText(PRIVACY, 'en')
    for (const name of ['Resend', 'Google', 'Cloudflare', 'OpenRouter', 'Railway']) {
      expect(zh).toContain(name)
      expect(en).toContain(name)
    }
    // No sale of data, no ads/tracking.
    expect(zh).toContain('不出售')
    expect(en.toLowerCase()).toContain('do not sell')
    expect(zh).toContain('追踪')
    expect(en.toLowerCase()).toContain('tracking')
  })

  it('privacy: states what is public and how deletion works', () => {
    const zh = legalText(PRIVACY, 'zh')
    const en = legalText(PRIVACY, 'en').toLowerCase()
    expect(zh).toContain('显示名称')
    expect(en).toContain('display name')
    expect(zh).toContain('删除')
    expect(en).toContain('deletion')
  })

  it('terms: covers license, review, acceptable use and disclaimers', () => {
    const zh = legalText(TERMS, 'zh')
    const en = legalText(TERMS, 'en').toLowerCase()
    for (const term of ['许可', '审核', '不得', '免责', '责任限制', '下架']) {
      expect(zh).toContain(term)
    }
    for (const term of ['license', 'review', 'must not', 'disclaimer', 'limitation of liability', 'unlisted']) {
      expect(en).toContain(term)
    }
  })
})
