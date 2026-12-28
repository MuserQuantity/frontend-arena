import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { UserMenu } from '@/components/user-menu'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

describe('UserMenu', () => {
  it('shows the Google profile image when the user has one', () => {
    const image = 'https://lh3.googleusercontent.com/a/google-avatar'
    const html = renderToStaticMarkup(<UserMenu name="Muser" email="muser@example.com" image={image} isAdmin={false} />)

    expect(html).toContain(`src="${image}"`)
    expect(html).toContain('Muser')
  })

  it('falls back to the name initial without a profile image', () => {
    const html = renderToStaticMarkup(<UserMenu name="Muser" email="muser@example.com" image={null} isAdmin={false} />)

    expect(html).not.toContain('<img')
    expect(html).toContain('>M</span>')
  })
})
