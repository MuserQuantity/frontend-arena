import Link from 'next/link'
import { SITE_NAME } from '@/lib/constants'
import { getViewer } from '@/lib/session'
import { cn } from '@/lib/utils'
import { getServerI18n } from '@/lib/i18n/server'
import { LanguageToggle } from './language-toggle'
import { NavLinks, SignInLink } from './nav-links'
import { ThemeToggle } from './theme-toggle'
import { UserMenu } from './user-menu'

export async function SiteHeader() {
  const [viewer, { t }] = await Promise.all([getViewer(), getServerI18n()])
  const nav = [
    { href: '/', label: t('概览') },
    { href: '/models', label: t('模型') },
    { href: '/check', label: t('模型快测') },
    { href: '/api', label: t('API') },
    ...(viewer ? [{ href: '/me', label: t('个人空间') }] : []),
    ...(viewer?.role === 'admin' ? [{ href: '/admin', label: t('管理后台') }] : []),
  ]

  return (
    <header className="topbar sticky top-0 z-40 border-b border-border">
      <div className="container flex h-14 items-center justify-between gap-3">
        <div className="@container/nav flex min-w-0 flex-1 items-center gap-3 lg:gap-6">
          <Link href="/" className="inline-flex shrink-0 items-center gap-2.5 rounded-md whitespace-nowrap">
            <img src="/icon.svg" alt="" width={26} height={26} className="block size-[26px] object-contain" />
            <span className={cn('text-[15px] font-semibold tracking-[-0.015em] text-text', viewer && 'sm:@max-xl/nav:sr-only')}>
              {SITE_NAME}
            </span>
          </Link>
          <NavLinks items={nav} className="no-scrollbar hidden overflow-x-auto sm:flex" />
        </div>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          {viewer ? (
            <UserMenu name={viewer.name} email={viewer.email} image={viewer.image} isAdmin={viewer.role === 'admin'} />
          ) : (
            <SignInLink />
          )}
        </div>
      </div>
      <NavLinks items={nav} className="container no-scrollbar h-11 overflow-x-auto pb-2 sm:hidden max-sm:px-3" />
    </header>
  )
}
