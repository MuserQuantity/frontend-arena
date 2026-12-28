import { apiMarkdown } from '@/lib/api-docs'
import { getLocale } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const lang = new URL(request.url).searchParams.get('lang')
  const locale = lang === 'en' || lang === 'zh' ? lang : await getLocale()
  return new Response(apiMarkdown(locale), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
