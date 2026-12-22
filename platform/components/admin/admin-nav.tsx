'use client'

import { usePathname } from 'next/navigation'
import { TabNav } from '@/components/tab-nav'

const ITEMS = [
  { key: '/admin/prompts', href: '/admin/prompts', label: '平台提示词' },
  { key: '/admin/models', href: '/admin/models', label: '模型' },
  { key: '/admin/users', href: '/admin/users', label: '用户与管理员' },
  { key: '/admin/settings', href: '/admin/settings', label: 'AI 审核设置' },
]

export function AdminNav({ queueCount }: { queueCount: number }) {
  const pathname = usePathname()
  return (
    <TabNav
      label="管理后台"
      // Review details live under /admin/reviews and belong to the queue.
      active={ITEMS.find((item) => pathname.startsWith(item.href))?.key ?? '/admin'}
      items={[
        { key: '/admin', href: '/admin', label: '审核队列', count: queueCount || undefined, alert: true },
        ...ITEMS,
      ]}
    />
  )
}
