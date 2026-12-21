'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      aria-label="切换深浅色主题"
      title="切换深浅色主题"
      className="flex h-8 w-8 items-center justify-center border border-border text-text-muted transition-colors hover:border-border-strong hover:text-text active:scale-[0.97]"
    >
      <Sun className="hidden h-4 w-4 dark:block" strokeWidth={1.8} />
      <Moon className="block h-4 w-4 dark:hidden" strokeWidth={1.8} />
    </button>
  )
}
