import { afterEach, describe, expect, it, vi } from 'vitest'

describe('auth Google provider', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('refreshes the local user profile from Google on sign-in', async () => {
    vi.resetModules()
    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client-id')
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'test-client-secret')

    const { auth } = await import('@/lib/auth')

    expect(auth.options.socialProviders?.google).toMatchObject({
      overrideUserInfoOnSignIn: true,
    })
  })
})
