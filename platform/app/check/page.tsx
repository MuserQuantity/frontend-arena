import type { Metadata } from 'next'
import { QuickCheck } from '@/components/quick-check/quick-check'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SITE_NAME } from '@/lib/constants'
import { getActiveModels } from '@/lib/data'
import { isPaperId, newPaperId } from '@/lib/quick-check/questions'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'
import { getServerI18n } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getServerI18n()
  const description = t('用一组动态题目快速测试模型的指令遵循、状态追踪、代码理解、空间布局和逻辑推理能力，也能检测 Claude 模型是否跳过思考。免登录，本地判分，支持同卷复测和历史对比。')
  const title = `${t('模型快测')} · ${SITE_NAME}`
  return {
    title: t('模型快测'),
    description,
    alternates: { canonical: '/check' },
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      siteName: SITE_NAME,
      url: `${SITE_URL}/check`,
      title,
      description,
      images: [{ ...DEFAULT_OG_IMAGE, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  }
}

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ paper?: string }> }) {
  const [{ paper }, models] = await Promise.all([searchParams, getActiveModels()])
  const initialId = isPaperId(paper) ? paper : newPaperId('quick')

  return (
    <>
      <SiteHeader />
      <main className="container mb-16 overflow-x-clip">
        <QuickCheck initialId={initialId} modelNames={models.map((model) => model.name)} />
      </main>
      <SiteFooter />
    </>
  )
}
