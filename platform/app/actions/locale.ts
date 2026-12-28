'use server'

import { cookies } from 'next/headers'
import { LOCALE_COOKIE, LOCALES, type Locale } from '@/lib/i18n/messages'

export async function setSiteLocale(locale: Locale) {
  if (!LOCALES.includes(locale)) return
  ;(await cookies()).set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })
}
