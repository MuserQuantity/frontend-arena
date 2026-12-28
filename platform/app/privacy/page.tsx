import type { Metadata } from 'next'
import { LegalDocView } from '@/components/legal-page'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SITE_NAME } from '@/lib/constants'
import { PRIVACY } from '@/lib/legal'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'

export const dynamic = 'force-dynamic'

const DESCRIPTION = `${SITE_NAME} 如何收集、存储和共享你的信息：邮箱登录、可选 Google 登录、提交内容与审核所涉及的第三方服务。`

export const metadata: Metadata = {
  title: '隐私政策',
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/privacy` },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: SITE_NAME,
    url: `${SITE_URL}/privacy`,
    title: `隐私政策 · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
}

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        <LegalDocView doc={PRIVACY} />
      </main>
      <SiteFooter />
    </>
  )
}
