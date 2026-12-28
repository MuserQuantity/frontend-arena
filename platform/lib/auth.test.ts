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

  it('keeps the local email and verification state out of Google profile sync', async () => {
    const { sanitizeGoogleProfileUpdate } = await import('@/lib/auth')
    const context = { path: '/callback/:id', params: { id: 'google' } }

    expect(
      sanitizeGoogleProfileUpdate(
        {
          name: '  Muser  ',
          email: 'changed@example.com',
          emailVerified: true,
          image: 'https://example.com/avatar.png',
        },
        context,
      ),
    ).toStrictEqual({
      data: {
        name: 'Muser',
        email: undefined,
        emailVerified: undefined,
      },
    })
  })

  it('preserves the saved nickname when Google omits one', async () => {
    const { sanitizeGoogleProfileUpdate } = await import('@/lib/auth')

    expect(
      sanitizeGoogleProfileUpdate(
        { name: '', email: 'person@example.com', emailVerified: true },
        { path: '/callback/:id', params: { id: 'google' } },
      ),
    ).toStrictEqual({
      data: {
        name: undefined,
        email: undefined,
        emailVerified: undefined,
      },
    })
  })

  it('leaves unrelated user updates and providers unchanged', async () => {
    const { sanitizeGoogleProfileUpdate } = await import('@/lib/auth')

    expect(
      sanitizeGoogleProfileUpdate({ emailVerified: true }, { path: '/callback/:id', params: { id: 'google' } }),
    ).toBeUndefined()
    expect(
      sanitizeGoogleProfileUpdate(
        { name: '', email: 'person@example.com' },
        { path: '/callback/:id', params: { id: 'github' } },
      ),
    ).toBeUndefined()
  })
})
