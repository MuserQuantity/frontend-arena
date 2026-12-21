import Link from 'next/link'
import { cn } from '@/lib/utils'

export function CategoryFilter({
  counts,
  active,
}: {
  counts: Record<string, number>
  active?: string
}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const items = [
    { key: undefined, label: '全部', count: total },
    ...Object.entries(counts).map(([key, count]) => ({ key, label: key, count })),
  ]
  return (
    <nav aria-label="分类筛选" className="no-scrollbar -mb-px flex overflow-x-auto border-b border-border">
      {items.map((item) => {
        const isActive = item.key === active
        return (
          <Link
            key={item.label}
            href={item.key ? `/?category=${encodeURIComponent(item.key)}` : '/'}
            scroll={false}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-[13px] transition-colors first:pl-0',
              isActive
                ? 'text-text after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-text first:after:left-0'
                : 'text-text-dim hover:text-text',
            )}
          >
            {item.label}
            <span className="tnum font-mono text-[11px] text-text-dim">{item.count}</span>
          </Link>
        )
      })}
    </nav>
  )
}
