import { isIP } from 'node:net'
import { NextResponse, type NextRequest } from 'next/server'
import { LOCALE_COOKIE, translateValue } from '@/lib/i18n/messages'

// One Railway replica. A fast scroll can fetch many WebPs, but shouldn't spend
// the budget for opening a preview, reading a prompt or calling the keyed API.
const limits = {
  page: { burst: 30, refillMs: 500 },
  board: { burst: 24, refillMs: 500 },
  thumbnail: { burst: 120, refillMs: 125 },
  render: { burst: 18, refillMs: 1500 },
  prompt: { burst: 12, refillMs: 1500 },
  catalog: { burst: 30, refillMs: 1000 },
}

function budget({ pathname, searchParams }: NextRequest['nextUrl']): keyof typeof limits {
  if (pathname.startsWith('/thumbnail/')) {
    // Converting a WebP for a social preview costs substantially more CPU.
    return /^(jpe?g|png)$/i.test(searchParams.get('format') ?? '') ? 'render' : 'thumbnail'
  }
  if (pathname.startsWith('/render/')) return 'render'
  if (pathname.startsWith('/prompt/')) return 'prompt'
  if (pathname.startsWith('/board/')) return 'board'
  if (pathname.startsWith('/api/v1/')) return 'catalog'
  return 'page'
}

const MAX_BUCKETS = 10_000
const fullAt = new Map<string, number>()

export function proxy(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return NextResponse.next()

  // Railway overwrites X-Real-IP. Do not use a client-supplied forwarding chain.
  const ip = request.headers.get('x-real-ip') ?? ''
  const group = budget(request.nextUrl)
  const { burst, refillMs } = limits[group]
  const key = `${group}:${isIP(ip) ? ip : 'direct'}`
  const now = Date.now()
  // Each accepted request delays a full bucket by one refill interval.
  const next = Math.max(fullAt.get(key) ?? now, now) + refillMs
  const wait = next - burst * refillMs - now
  if (wait > 0) {
    const headers = { 'Retry-After': String(Math.ceil(wait / 1000)), 'Cache-Control': 'private, no-store' }
    const locale = request.cookies.get(LOCALE_COOKIE)?.value === 'en' ? 'en' : 'zh'
    const error = translateValue(locale, '访问过于频繁，请稍后再试。')
    return group === 'catalog'
      ? Response.json({ error }, { status: 429, headers })
      : new Response(error, { status: 429, headers })
  }
  fullAt.delete(key)
  if (fullAt.size >= MAX_BUCKETS) fullAt.delete(fullAt.keys().next().value!)
  fullAt.set(key, next)
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/', '/models', '/check', '/api', '/r/:id', '/render/:id', '/thumbnail/:id', '/prompt/:id',
    '/board/results', '/api/v1/prompts', '/api/v1/models',
  ],
}
