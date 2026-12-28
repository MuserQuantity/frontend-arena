import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CategorySelect } from '@/components/category-select'
import { I18nProvider } from '@/components/i18n/provider'

describe('CategorySelect', () => {
  it('shows the selected controlled category in English while submitting its canonical value', () => {
    const html = renderToStaticMarkup(
      <I18nProvider locale="en">
        <CategorySelect id="category" defaultValue="物理与仿真" />
      </I18nProvider>,
    )

    expect(html).toContain('Physics &amp; simulation')
    expect(html).toContain('value="物理与仿真"')
  })
})
