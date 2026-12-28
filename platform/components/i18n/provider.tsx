'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_LOCALE,
  translate,
  translateValue,
  type Locale,
  type MessageKey,
  type MessageValues,
} from '@/lib/i18n/messages'

type I18nContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: MessageKey, values?: MessageValues) => string
  tv: (value: string, values?: MessageValues) => string
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key, values) => translate(DEFAULT_LOCALE, key, values),
  tv: (value, values) => translateValue(DEFAULT_LOCALE, value, values),
})

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const [activeLocale, setActiveLocale] = useState(locale)

  useEffect(() => {
    setActiveLocale(locale)
  }, [locale])

  const value = useMemo<I18nContextValue>(
    () => ({
      locale: activeLocale,
      setLocale: setActiveLocale,
      t: (key, values) => translate(activeLocale, key, values),
      tv: (value, values) => translateValue(activeLocale, value, values),
    }),
    [activeLocale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}

/** Localized text usable from both Server and Client Components. */
export function T({ id, values }: { id: MessageKey; values?: MessageValues }) {
  const { t } = useI18n()
  return <>{t(id, values)}</>
}
