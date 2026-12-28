import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LegalDocView } from '@/components/legal-page'
import { CONTACT_URL, PRIVACY, TERMS } from '@/lib/legal'

describe('LegalDocView', () => {
  it('renders the privacy policy in both languages', () => {
    const html = renderToStaticMarkup(<LegalDocView doc={PRIVACY} />)
    expect(html).toContain('隐私政策')
    expect(html).toContain('Privacy Policy')
    expect(html).toMatch(/<h1[^>]*>隐私政策<\/h1>/)
    expect(html.indexOf('id="zh"')).toBeLessThan(html.indexOf('id="en"'))
    expect(html).toContain('我们收集的信息')
    expect(html).toContain('Information we collect')
    expect(html).toContain('lang="en"')
    // Language jump links and the last-updated date.
    expect(html).toContain('href="#zh"')
    expect(html).toContain('href="#en"')
    expect(html).toContain(PRIVACY.updatedAt)
    // The contact URL is a real link, not bare text.
    expect(html).toContain(`href="${CONTACT_URL}"`)
  })

  it('puts the selected English half first while keeping both languages available', () => {
    const html = renderToStaticMarkup(<LegalDocView doc={PRIVACY} locale="en" />)
    expect(html).toMatch(/<h1[^>]*>Privacy Policy<\/h1>/)
    expect(html).toContain('隐私政策 · Last updated')
    expect(html.indexOf('id="en"')).toBeLessThan(html.indexOf('id="zh"'))
    expect(html).toContain('Information we collect')
    expect(html).toContain('我们收集的信息')
  })

  it('renders the terms in both languages', () => {
    const html = renderToStaticMarkup(<LegalDocView doc={TERMS} />)
    expect(html).toContain('服务条款')
    expect(html).toContain('Terms of Service')
    expect(html).toMatch(/<h1[^>]*>服务条款<\/h1>/)
    expect(html).toContain('提交内容与授权')
    expect(html).toContain('Acceptable use')
    expect(html).toContain(`href="${CONTACT_URL}"`)
    expect(renderToStaticMarkup(<LegalDocView doc={TERMS} locale="en" />)).toMatch(/<h1[^>]*>Terms of Service<\/h1>/)
  })
})
