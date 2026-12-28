import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITE_NAME } from '@/lib/constants'
import { getPlatformResults } from '@/lib/data'
import { getResultView } from '@/lib/result-access'
import { formatResultShareMeta } from '@/lib/share'
import { ResultShareStage } from '@/components/arena/result-share-stage'
import { getServerI18n } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

const loadResult = cache(getResultView)

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [result, { locale, t }] = await Promise.all([loadResult((await params).id), getServerI18n()])
  if (!result) {
    return {
      title: t('结果不存在'),
      robots: { index: false, follow: false },
    }
  }
  const meta = formatResultShareMeta({
    id: result.id,
    promptTitle: result.promptTitle,
    promptHidden: result.promptHidden,
    promptSummary: result.promptSummary,
    promptCategory: result.promptCategory,
    modelName: result.model.name,
    effort: result.effort,
    durationSec: result.durationSec,
    agent: result.agent,
    provider: result.provider,
    authorName: result.authorName,
    authorNameKey: result.authorNameKey,
    hasThumbnail: result.hasThumbnail,
  }, locale)

  if (!result.isPublic) {
    return {
      title: { absolute: meta.fullTitle },
      description: meta.description,
      robots: { index: false, follow: false },
    }
  }

  return {
    title: { absolute: meta.fullTitle },
    description: meta.description,
    alternates: { canonical: meta.pageUrl },
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      siteName: SITE_NAME,
      url: meta.pageUrl,
      title: meta.title,
      description: meta.description,
      images: [
        {
          url: meta.imageUrl,
          width: meta.imageWidth,
          height: meta.imageHeight,
          alt: meta.title,
          type: meta.imageType,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      images: [meta.imageUrl],
    },
  }
}

export default async function ResultPage({ params }: Props) {
  const [result, { locale }] = await Promise.all([loadResult((await params).id), getServerI18n()])
  if (!result) notFound()

  const meta = formatResultShareMeta({
    id: result.id,
    promptTitle: result.promptTitle,
    promptHidden: result.promptHidden,
    promptSummary: result.promptSummary,
    promptCategory: result.promptCategory,
    modelName: result.model.name,
    effort: result.effort,
    durationSec: result.durationSec,
    agent: result.agent,
    provider: result.provider,
    authorName: result.authorName,
    authorNameKey: result.authorNameKey,
    hasThumbnail: result.hasThumbnail,
  }, locale)

  const runs = result.isPublic ? (await getPlatformResults([result.promptId]))[result.promptId] ?? [] : []
  // The board leaves out results of hidden models, whose own pages still work.
  const comparable = runs.length > 1 && runs.some((r) => r.id === result.id)

  return <ResultShareStage result={result} shareTitle={meta.title} runs={comparable ? runs : undefined} />
}
