import type { Metadata } from 'next'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { reviews } from '@/lib/db/schema'
import { requireAdminPage } from '@/lib/session'
import { PageIntro } from '@/components/ledger'
import { SiteHeader } from '@/components/site-header'
import { AdminNav } from '@/components/admin/admin-nav'
import { getServerI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n()
  return { title: t('管理后台'), robots: { index: false } }
}
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [, { t }] = await Promise.all([requireAdminPage(), getServerI18n()])
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reviews)
    .where(eq(reviews.status, 'needs_human'))

  return (
    <>
      <SiteHeader />
      <main className="container overflow-x-clip pb-16">
        <PageIntro title={t('平台运营')} />
        <AdminNav queueCount={row?.count ?? 0} />
        {children}
      </main>
    </>
  )
}
