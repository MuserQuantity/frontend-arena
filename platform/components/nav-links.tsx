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
    <nav aria-label="主导航" className={cn('flex items-center gap-0.5', className)}>
      {items.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className="inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-[13.5px] font-medium text-text-dim transition-colors duration-200 hover:text-text aria-[current]:bg-text/6 aria-[current]:text-text max-[375px]:px-2.5 sm:max-md:px-2"
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
