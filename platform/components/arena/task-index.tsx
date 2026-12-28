'use client'

import { ArrowDown } from 'lucide-react'
import { pad2 } from '@/lib/format'
import { useI18n } from '@/components/i18n/provider'

export function taskAnchorId(index: number) {
  return `task-${pad2(index + 1)}`
}

export function TaskIndex({ items }: { items: { id: string; title: string }[] }) {
  const { t } = useI18n()
  if (items.length < 2) return null
  return (
    <nav aria-label={t('提示词目录')} className="mt-3">
      <ol className="-mx-3 grid sm:grid-cols-2 sm:gap-x-4 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.id} className="min-w-0">
            <a
              href={`#${taskAnchorId(i)}`}
              className="group flex h-10 items-center gap-3 rounded-lg px-3 text-text-muted transition-colors duration-200 hover:bg-surface-strong hover:text-text"
            >
              <span className="tnum relative grid shrink-0 overflow-hidden font-mono text-[12px] text-text-dim *:transition-[translate] *:duration-300 *:ease-glide">
                <span className="group-hover:translate-y-full">{pad2(i + 1)}</span>
                <ArrowDown className="absolute inset-0 m-auto size-3.5 -translate-y-[130%] text-brand group-hover:translate-y-0" />
              </span>
              <span className="truncate text-[13.5px]">{item.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
