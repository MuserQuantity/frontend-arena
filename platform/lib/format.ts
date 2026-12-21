/** 4:05 / 1:02:30 style durations for the ledger's mono columns; 0 means not recorded. */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec))
  if (s === 0) return '—'
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

export function formatLimit(sec: number): string {
  if (sec % 60 === 0) return `${sec / 60} 分钟`
  return formatDuration(sec)
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatDate(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Shanghai',
  }).format(date)
}

const TIER_RE = /^(max|xhigh|high|medium|low|mini|ultra|thinking|pro|flash)$/i

/** "Gemini 3.1 Pro" → { base: "Gemini 3.1", tier: "Pro" } */
export function splitModelName(name: string): { base: string; tier?: string } {
  const idx = name.lastIndexOf(' ')
  if (idx > 0) {
    const last = name.slice(idx + 1)
    if (TIER_RE.test(last)) return { base: name.slice(0, idx), tier: last }
  }
  return { base: name }
}
