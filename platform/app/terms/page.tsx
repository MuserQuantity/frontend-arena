import type { Metadata } from 'next'
import { LegalDocView } from '@/components/legal-page'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SITE_NAME } from '@/lib/constants'
import { TERMS } from '@/lib/legal'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'
import { getServerI18n } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getServerI18n()
  const description = t('使用 {site} 的条款：账户、提交内容的授权与审核、使用规范、生成结果免责声明与责任限制。', { site: SITE_NAME })
  const title = `${t('服务条款')} · ${SITE_NAME}`
  return {
    title: t('服务条款'),
    description,
    alternates: { canonical: `${SITE_URL}/terms` },
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      siteName: SITE_NAME,
      url: `${SITE_URL}/terms`,
      title,
      description,
      images: [{ ...DEFAULT_OG_IMAGE, alt: title }],
    },
  }
}

export default async function TermsPage() {
  const { locale } = await getServerI18n()
  return (
    <>
      <SiteHeader />
      <main className="container">
        <LegalDocView doc={TERMS} locale={locale} />
      </main>
      <SiteFooter />
    </>
  )
}
