'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { setSiteLocale } from '@/app/actions/locale'
import { useI18n } from '@/components/i18n/provider'
import { cn } from '@/lib/utils'
import type { Locale } from '@/lib/i18n/messages'

const OPTIONS: { locale: Locale; label: string; titleKey: '切换到中文' | '切换到英文' }[] = [
  { locale: 'zh', label: '中', titleKey: '切换到中文' },
  { locale: 'en', label: 'EN', titleKey: '切换到英文' },
]

export function LanguageToggle({ className }: { className?: string }) {
  const router = useRouter()
  const { locale, setLocale, t } = useI18n()
  const [pending, startTransition] = useTransition()

  function choose(next: Locale) {
    if (next === locale || pending) return
    const previous = locale
    setLocale(next)
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en'
    startTransition(async () => {
      try {
        await setSiteLocale(next)
        router.refresh()
      } catch {
        setLocale(previous)
        document.documentElement.lang = previous === 'zh' ? 'zh-CN' : 'en'
        toast.error(t('无法保存语言选择，请重试'))
      }
    })
  }

  return (
    <div role="group" aria-label={t('网站语言')} className={cn('tab-strip h-9 rounded-full p-0.5', className)}>
      {OPTIONS.map((option) => (
        <button
          key={option.locale}
          type="button"
          title={t(option.titleKey)}
          aria-pressed={locale === option.locale}
          disabled={pending && locale !== option.locale}
          onClick={() => choose(option.locale)}
          className={cn('h-8 rounded-full px-2 font-mono text-[11.5px] tracking-[0.02em]', option.locale === 'en' && 'w-8')}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
