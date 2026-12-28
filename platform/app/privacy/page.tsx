import type { Metadata } from 'next'
import { LegalDocView } from '@/components/legal-page'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SITE_NAME } from '@/lib/constants'
import { PRIVACY } from '@/lib/legal'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'
import { getServerI18n } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getServerI18n()
  const description = t('{site} 如何收集、存储和共享你的信息：邮箱登录、可选 Google 登录、提交内容与审核所涉及的第三方服务。', { site: SITE_NAME })
  const title = `${t('隐私政策')} · ${SITE_NAME}`
  return {
    title: t('隐私政策'),
    description,
    alternates: { canonical: `${SITE_URL}/privacy` },
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      siteName: SITE_NAME,
      url: `${SITE_URL}/privacy`,
      title,
      description,
      images: [{ ...DEFAULT_OG_IMAGE, alt: title }],
    },
  }
}

export default async function PrivacyPage() {
  const { locale } = await getServerI18n()
  return (
    <>
      <SiteHeader />
      <main className="container">
        <LegalDocView doc={PRIVACY} locale={locale} />
      </main>
      <SiteFooter />
    </>
  )
}
