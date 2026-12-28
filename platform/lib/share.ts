import { SITE_NAME, effortBadge } from '@/lib/constants'
import { formatDuration } from '@/lib/format'
import { translateValue } from '@/lib/i18n/messages'

export const SITE_URL = (
  (typeof window !== 'undefined' && window.location.origin) ||
  process.env.BETTER_AUTH_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : 'https://frontend-arena.org')
).replace(/\/+$/, '')

export function resultPageUrl(publicId: string) {
  return `${SITE_URL}/r/${publicId}`
}

export const DEFAULT_OG_IMAGE = {
  url: `${SITE_URL}/og-image.png`,
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: SITE_NAME,
} as const

export type ResultShareInput = {
  id: string
  promptTitle: string
  promptHidden: boolean
  promptSummary: string
  promptCategory: string
  modelName: string
  effort: string
  durationSec: number
  agent: string
  provider: string
  authorName: string
  authorNameKey: '平台' | null
  hasThumbnail: boolean
}

export type ResultShareMeta = {
  title: string
  fullTitle: string
  description: string
  pageUrl: string
  imageUrl: string
  imageWidth: number
  imageHeight: number
  imageType: string
}

function clip(text: string, max: number) {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

export function formatResultShareMeta(input: ResultShareInput, locale: 'zh' | 'en' = 'zh'): ResultShareMeta {
  const effort = effortBadge(input.effort)
  const modelLabel = effort ? `${input.modelName} (${effort})` : input.modelName
  const promptTitle = input.promptHidden ? translateValue(locale, '未公开提示词') : input.promptTitle
  const title = `${modelLabel} · ${promptTitle}`
  const fullTitle = `${title} · ${SITE_NAME}`

  const summary = input.promptHidden ? '' : input.promptSummary.trim()
  const category = input.promptHidden ? '' : input.promptCategory
  const lead =
    summary && summary !== input.promptTitle.trim()
      ? summary
      : `${category ? `[${translateValue(locale, category)}] ` : ''}${promptTitle}`

  const metaParts = [
    locale === 'en' ? `Model: ${modelLabel}` : `模型：${modelLabel}`,
    input.durationSec > 0 ? (locale === 'en' ? `Run time ${formatDuration(input.durationSec)}` : `用时 ${formatDuration(input.durationSec)}`) : '',
    input.agent.trim(),
    input.provider.trim(),
    input.authorName && input.authorNameKey !== '平台'
      ? locale === 'en'
        ? `Submitted by ${input.authorName}`
        : `提交：${input.authorName}`
      : '',
  ].filter(Boolean)

  const description = clip(`${lead}｜${metaParts.join(' · ')}`, 180)
  const pageUrl = resultPageUrl(input.id)

  if (input.hasThumbnail) {
    return {
      title,
      fullTitle,
      description,
      pageUrl,
      imageUrl: `${SITE_URL}/thumbnail/${input.id}?format=jpg`,
      imageWidth: 640,
      imageHeight: 400,
      imageType: 'image/jpeg',
    }
  }

  return {
    title,
    fullTitle,
    description,
    pageUrl,
    imageUrl: DEFAULT_OG_IMAGE.url,
    imageWidth: DEFAULT_OG_IMAGE.width,
    imageHeight: DEFAULT_OG_IMAGE.height,
    imageType: DEFAULT_OG_IMAGE.type,
  }
}
