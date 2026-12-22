import Link from 'next/link'
import { SITE_NAME } from '@/lib/constants'
import { getViewer } from '@/lib/session'
import { NavLinks } from './nav-links'
import { ThemeToggle } from './theme-toggle'
import { UserMenu } from './user-menu'

export async function SiteHeader() {
  const viewer = await getViewer()
  const nav = [
    { href: '/', label: 'Overview' },
    { href: '/models', label: 'Models' },
    { href: '/api', label: 'API' },
    ...(viewer ? [{ href: '/me', label: 'Workspace' }] : []),
    ...(viewer?.role === 'admin' ? [{ href: '/admin', label: 'Admin' }] : []),
  ]

  return (
    <header className="topbar sticky top-0 z-40 border-b border-border">
      <div className="container flex h-14 items-center justify-between gap-3">
        <div className="flex items-center gap-4 lg:gap-6">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-md whitespace-nowrap">
            <img src="/logo.png" alt="" width={26} height={26} className="block size-[26px] object-contain" />
            <span className="text-[15px] font-semibold tracking-[-0.015em] text-text">{SITE_NAME}</span>
          </Link>
          <NavLinks items={nav} className="hidden sm:flex" />
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {viewer ? (
            <UserMenu name={viewer.name} email={viewer.email} isAdmin={viewer.role === 'admin'} />
          ) : (
            <Link href="/sign-in" className="btn btn-solid px-4">
              登录
            </Link>
          )}
        </div>
      </div>
      <NavLinks items={nav} className="container no-scrollbar h-11 overflow-x-auto pb-2 sm:hidden max-sm:px-3" />
    </header>
  )
}
