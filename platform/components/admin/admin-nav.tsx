'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/admin', label: '审核队列', match: (p: string) => p === '/admin' || p.startsWith('/admin/reviews') },
  { href: '/admin/prompts', label: '平台提示词', match: (p: string) => p.startsWith('/admin/prompts') },
  { href: '/admin/models', label: '模型', match: (p: string) => p.startsWith('/admin/models') },
  { href: '/admin/users', label: '用户与管理员', match: (p: string) => p.startsWith('/admin/users') },
  { href: '/admin/settings', label: 'AI 审核设置', match: (p: string) => p.startsWith('/admin/settings') },
]

export function AdminNav({ queueCount }: { queueCount: number }) {
  const pathname = usePathname()
  return (
    <nav aria-label="管理后台" className="no-scrollbar flex overflow-x-auto border-b border-border">
      {ITEMS.map((item) => {
        const active = item.match(pathname)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-[13px] transition-colors first:pl-0',
              active
                ? 'text-text after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-text first:after:left-0'
                : 'text-text-dim hover:text-text',
            )}
          >
            {item.label}
            {item.href === '/admin' && queueCount > 0 && (
              <span className="tnum bg-warning px-1 font-mono text-[11px] text-bg">{queueCount}</span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
