'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { viewTransition } from '@/lib/view-transition'
import { useI18n } from '@/components/i18n/provider'

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useI18n()

  /** The new theme opens as a circle from the button; see html[data-reveal] in globals.css. */
  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const root = document.documentElement
    root.style.setProperty('--reveal-x', `${x}px`)
    root.style.setProperty('--reveal-y', `${y}px`)
    root.style.setProperty('--reveal-r', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
    root.dataset.reveal = 'theme'
    const transition = viewTransition(() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'))
    if (transition) transition.finished.finally(() => delete root.dataset.reveal)
    else delete root.dataset.reveal
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t('切换深浅色主题')}
      title={t('切换深浅色主题')}
      className="grid size-9 place-items-center rounded-full text-text-muted transition-[background-color,color,scale] duration-200 hover:bg-text/6 hover:text-text active:scale-90"
    >
      <Sun className="hidden size-[17px] dark:block" strokeWidth={1.8} />
      <Moon className="block size-[17px] dark:hidden" strokeWidth={1.8} />
    </button>
  )
}
