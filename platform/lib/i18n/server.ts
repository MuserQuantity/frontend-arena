import { cache } from 'react'
import { cookies } from 'next/headers'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  translate,
  translateUserMessage,
  translateValue,
  type Locale,
  type MessageKey,
  type MessageValues,
} from './messages'

export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value
  return value === 'en' ? 'en' : DEFAULT_LOCALE
})

export async function getServerI18n() {
  const locale = await getLocale()
  return {
    locale,
    t: (key: MessageKey, values?: MessageValues) => translate(locale, key, values),
    tv: (value: string, values?: MessageValues) => translateValue(locale, value, values),
  }
}

export async function localizeUserMessage(message: string) {
  const locale = await getLocale()
  return translateUserMessage(locale, message)
}
