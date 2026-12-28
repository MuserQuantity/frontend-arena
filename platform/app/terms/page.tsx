import type { Metadata } from 'next'
import { LegalDocView } from '@/components/legal-page'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SITE_NAME } from '@/lib/constants'
import { TERMS } from '@/lib/legal'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'

export const dynamic = 'force-dynamic'

const DESCRIPTION = `使用 ${SITE_NAME} 的条款：账户、提交内容的授权与审核、使用规范、生成结果免责声明与责任限制。`

export const metadata: Metadata = {
  title: '服务条款',
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/terms` },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: SITE_NAME,
    url: `${SITE_URL}/terms`,
    title: `服务条款 · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
}

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        <LegalDocView doc={TERMS} />
      </main>
      <SiteFooter />
    </>
  )
}
