'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { PUBLIC_ID } from '@/lib/public-id'
import { cn } from '@/lib/utils'
import { useI18n } from '@/components/i18n/provider'

export function SignInLink() {
  const pathname = usePathname()
  const { t } = useI18n()
  // A personal preview and a missing result show the same 404 to a signed-out visitor.
  const preview = pathname.startsWith('/r/') && PUBLIC_ID.test(pathname.slice(3))
  return (
    <Link href={preview ? `/sign-in?next=${encodeURIComponent(pathname)}` : '/sign-in'} className="btn btn-solid px-4">
      {t('登录')}
    </Link>
  )
}

export function NavLinks({
  items,
  className,
}: {
  items: { href: string; label: string }[]
  className?: string
}) {
  const pathname = usePathname()
  const { t } = useI18n()
  return (
    <nav aria-label={t('主导航')} className={cn('flex items-center gap-0.5', className)}>
      {items.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className="inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-[13.5px] font-medium whitespace-nowrap text-text-dim transition-colors duration-200 hover:text-text aria-[current]:bg-text/6 aria-[current]:text-text max-[375px]:px-2.5 sm:max-lg:px-1.5"
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
