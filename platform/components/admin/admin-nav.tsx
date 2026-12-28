'use client'

import { usePathname } from 'next/navigation'
import { TabNav } from '@/components/tab-nav'
import { useI18n } from '@/components/i18n/provider'


export function AdminNav({ queueCount }: { queueCount: number }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const items = [
    { key: '/admin/prompts', href: '/admin/prompts', label: t('平台提示词') },
    { key: '/admin/models', href: '/admin/models', label: t('模型') },
    { key: '/admin/users', href: '/admin/users', label: t('用户与管理员') },
    { key: '/admin/settings', href: '/admin/settings', label: t('AI 审核设置') },
  ]
  return (
    <TabNav
      label={t('管理后台')}
      // Review details live under /admin/reviews and belong to the queue.
      active={items.find((item) => pathname.startsWith(item.href))?.key ?? '/admin'}
      items={[
        { key: '/admin', href: '/admin', label: t('审核队列'), count: queueCount || undefined, alert: true },
        ...items,
      ]}
    />
  )
}
