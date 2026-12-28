import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Unlink } from 'lucide-react'
import { EmptyState } from '@/components/ledger'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getServerI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n()
  return { title: t('页面不存在') }
}

export default async function NotFound() {
  const { t } = await getServerI18n()
  return (
    <>
      <SiteHeader />
      <main className="container pt-6 pb-16">
        <EmptyState icon={Unlink} title={t('页面不存在或暂未公开')}>
          {t('如果这是你的结果，请用提交账号登录后再试。旧版数字链接已停用，请从首页或个人空间重新打开。')}
        </EmptyState>
        <div className="mt-6 flex justify-center">
          <Link href="/" className="btn btn-solid">
            {t('浏览全部结果')} <ArrowRight />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
