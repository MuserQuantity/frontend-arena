import { describe, expect, it, vi } from 'vitest'

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
}))

describe('legal routes', () => {
  it('/privacy exports a page and its metadata', async () => {
    const mod = await import('@/app/privacy/page')
    expect(typeof mod.default).toBe('function')
    const metadata = await mod.generateMetadata()
    expect(metadata.title).toBe('隐私政策')
    expect(metadata.alternates?.canonical).toMatch(/\/privacy$/)
  })

  it('/terms exports a page and its metadata', async () => {
    const mod = await import('@/app/terms/page')
    expect(typeof mod.default).toBe('function')
    const metadata = await mod.generateMetadata()
    expect(metadata.title).toBe('服务条款')
    expect(metadata.alternates?.canonical).toMatch(/\/terms$/)
  })
})
