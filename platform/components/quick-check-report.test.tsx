import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { I18nProvider } from '@/components/i18n/provider'
import { makePaper } from '@/lib/quick-check/questions'
import { gradeSingles, type Report } from '@/lib/quick-check/score'
import { CheckReport } from '@/components/quick-check/report'

describe('CheckReport', () => {
  it('does not translate a pasted model reply that exactly matches interface copy', () => {
    const paper = makePaper('L1-C0FFEE')
    const replies = paper.questions.map((q) => String(q.answer))
    replies[0] = '约 30–90 秒'
    const graded = gradeSingles(paper, replies)
    if (!('marks' in graded)) throw new Error(graded.error)
    const report: Report = graded

    const html = renderToStaticMarkup(
      <I18nProvider locale="en">
        <CheckReport
          paper={paper}
          result={{
            attempt: { model: 'Test model', effort: 'high', provider: '', agent: '', paperId: paper.id, score: report.score, time: 1 },
            report,
            comparison: null,
          }}
          onRetry={() => {}}
        />
      </I18nProvider>,
    )

    expect(html).toContain('约 30–90 秒')
    expect(html).not.toContain('about 30–90 sec')
  })
})
