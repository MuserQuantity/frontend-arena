import { describe, expect, it } from 'vitest'
import { promptChecks, resultChecks } from '@/lib/harness/checks'

const validHtml = '<!doctype html><html><head><title>x</title></head><body><main>demo</main><script>console.log(1)</script></body></html>'

describe('resultChecks', () => {
  const base = {
    html: validHtml,
    promptListed: true,
    modelActive: true,
  }

  it('accepts any positive recorded duration without a prompt time limit', () => {
    const checks = resultChecks({ ...base, durationSec: 10 * 24 * 3600 + 1 })
    const duration = checks.find((check) => check.id === 'duration-recorded')

    expect(duration).toMatchObject({ pass: true, severity: 'hard' })
    expect(duration?.detail).not.toContain('时限')
    expect(checks.some((check) => check.id === 'time-limit')).toBe(false)
  })

  it('still requires a recorded duration', () => {
    const checks = resultChecks({ ...base, durationSec: 0 })
    const duration = checks.find((check) => check.id === 'duration-recorded')

    expect(duration).toMatchObject({ pass: false, severity: 'hard', detail: '未记录执行用时' })
  })
})

describe('promptChecks', () => {
  it('does not constrain prompt execution time', () => {
    const checks = promptChecks({
      title: '交互式星空',
      body: '实现一个可以拖动时间轴、切换星座连线的交互式星空页面。',
      duplicateTitle: false,
    })

    expect(checks.some((check) => check.id === 'time-limit')).toBe(false)
  })
})
