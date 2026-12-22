import { API_MARKDOWN } from '@/lib/api-docs'

export const dynamic = 'force-static'

export function GET() {
  return new Response(API_MARKDOWN, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
