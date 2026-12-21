'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export function NavLinks({
  items,
  className,
}: {
  items: { href: string; label: string }[]
  className?: string
}) {
  const pathname = usePathname()
  return (
    <nav aria-label="主导航" className={cn('flex items-stretch gap-6', className)}>
      {items.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative inline-flex items-center font-mono text-[11.5px] uppercase tracking-[0.14em] transition-colors duration-150 max-[375px]:text-[10px] max-[375px]:tracking-[0.07em] sm:max-lg:tracking-[0.07em]',
              active
                ? 'text-text after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-text'
                : 'text-text-dim hover:text-text',
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
