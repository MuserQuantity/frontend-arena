import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SiteFooter } from '@/components/site-footer'

describe('SiteFooter', () => {
  it('links to the privacy policy and terms from every page', () => {
    const html = renderToStaticMarkup(<SiteFooter />)
    expect(html).toContain('href="/privacy"')
    expect(html).toContain('href="/terms"')
    expect(html).toContain('隐私政策')
    expect(html).toContain('服务条款')
  })
})
