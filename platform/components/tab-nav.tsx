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
    <nav aria-label={label} className="tab-strip">
      {items.map((item) => (
        <Link key={item.key} href={item.href} scroll={false} aria-current={item.key === active ? 'page' : undefined}>
          {item.label}
          {item.count !== undefined && (
            <span
              className={cn(
                'tnum font-mono text-[11px]',
                item.alert && item.count > 0
                  ? 'grid h-[18px] min-w-[18px] place-items-center rounded-full bg-warning px-1 text-panel'
                  : 'text-text-dim',
              )}
            >
              {item.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  )
}
