import Link from 'next/link'
import { cn } from '@/lib/utils'

export function TabNav({
  items,
  active,
  label,
}: {
  items: { key: string; href: string; label: string; count?: number; alert?: boolean }[]
  active: string
  label: string
}) {
  return (
    <nav aria-label={label} className="no-scrollbar flex overflow-x-auto border-b border-border">
      {items.map((item) => {
        const isActive = item.key === active
        return (
          <Link
            key={item.key}
            href={item.href}
            scroll={false}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-1 px-2 py-3 text-xs transition-colors first:pl-0 last:pr-0 sm:gap-2 sm:px-4 sm:text-[13px]',
              isActive
                ? 'text-text after:absolute after:inset-x-2 after:bottom-0 after:h-px after:bg-text first:after:left-0 last:after:right-0 sm:after:inset-x-4'
                : 'text-text-dim hover:text-text',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  'tnum font-mono text-[11px]',
                  item.alert && item.count > 0 ? 'bg-warning px-1 text-bg' : 'text-text-dim',
                )}
              >
                {item.count}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
