import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITE_NAME } from '@/lib/constants'
import { getPlatformBoard } from '@/lib/data'
import { getResultView } from '@/lib/result-access'
import { formatResultShareMeta } from '@/lib/share'
import { ResultShareStage } from '@/components/arena/result-share-stage'

export const dynamic = 'force-dynamic'

const loadResult = cache(getResultView)

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadResult(Number((await params).id))
  if (!result) {
    return {
      title: '结果不存在',
      robots: { index: false, follow: false },
    }
  }
  const meta = formatResultShareMeta({
    id: result.id,
    promptTitle: result.promptTitle,
    promptSummary: result.promptSummary,
    promptCategory: result.promptCategory,
    modelName: result.model.name,
    effort: result.effort,
    durationSec: result.durationSec,
    agent: result.agent,
    provider: result.provider,
    authorName: result.authorName,
    hasThumbnail: result.hasThumbnail,
  })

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
      locale: 'zh_CN',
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
  const result = await loadResult(Number((await params).id))
  if (!result) notFound()

  const meta = formatResultShareMeta({
    id: result.id,
    promptTitle: result.promptTitle,
    promptSummary: result.promptSummary,
    promptCategory: result.promptCategory,
    modelName: result.model.name,
    effort: result.effort,
    durationSec: result.durationSec,
    agent: result.agent,
    provider: result.provider,
    authorName: result.authorName,
    hasThumbnail: result.hasThumbnail,
  })

  const [prompt] = result.isPublic ? await getPlatformBoard({ promptId: result.promptId }) : []
  // The board leaves out results of hidden models, whose own pages still work.
  const comparable = prompt?.results.length > 1 && prompt.results.some((r) => r.id === result.id)

  return <ResultShareStage result={result} shareTitle={meta.title} prompt={comparable ? prompt : undefined} />
}
