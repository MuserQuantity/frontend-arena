import { describe, expect, it } from 'vitest'

describe('legal routes', () => {
  it('/privacy exports a page and its metadata', async () => {
    const mod = await import('@/app/privacy/page')
    expect(typeof mod.default).toBe('function')
    expect(mod.metadata?.title).toBe('隐私政策')
    expect(mod.metadata?.alternates?.canonical).toMatch(/\/privacy$/)
  })

  it('/terms exports a page and its metadata', async () => {
    const mod = await import('@/app/terms/page')
    expect(typeof mod.default).toBe('function')
    expect(mod.metadata?.title).toBe('服务条款')
    expect(mod.metadata?.alternates?.canonical).toMatch(/\/terms$/)
  })
})
