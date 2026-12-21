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
    <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur-sm">
      <div className="container flex h-[52px] items-center justify-between gap-3 lg:gap-7">
        <div className="flex items-center gap-3 self-stretch lg:gap-7">
          <Link href="/" className="group inline-flex items-center gap-2.5 whitespace-nowrap no-underline">
            <img src="/logo.png" alt="" width={24} height={24} className="block h-6 w-6 object-contain" />
            <span className="text-[15px] font-semibold leading-none tracking-tight text-text">{SITE_NAME}</span>
          </Link>
          <span aria-hidden="true" className="hidden h-4 w-px bg-border sm:block" />
          <NavLinks items={nav} className="hidden self-stretch gap-2 sm:flex md:gap-3 lg:gap-6" />
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {viewer ? (
            <UserMenu name={viewer.name} email={viewer.email} isAdmin={viewer.role === 'admin'} />
          ) : (
            <Link
              href="/sign-in"
              className="inline-flex h-8 items-center bg-text px-4 text-[13px] font-medium text-bg transition-opacity hover:opacity-85"
            >
              登录
            </Link>
          )}
        </div>
      </div>
      <div className="border-t border-border sm:hidden">
        <NavLinks items={nav} className="container h-10 gap-4 max-[375px]:gap-2" />
      </div>
    </header>
  )
}
