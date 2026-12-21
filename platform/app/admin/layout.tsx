import type { Metadata } from 'next'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { reviews } from '@/lib/db/schema'
import { requireAdminPage } from '@/lib/session'
import { SiteHeader } from '@/components/site-header'
import { AdminNav } from '@/components/admin/admin-nav'

export const metadata: Metadata = { title: '管理后台', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage()
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reviews)
    .where(eq(reviews.status, 'needs_human'))

  return (
    <>
      <SiteHeader />
      <main className="container pb-16">
        <div className="flex flex-col gap-2 pb-6 pt-10">
          <span className="eyebrow">Admin · 管理后台</span>
          <h1 className="text-[clamp(24px,3.4vw,34px)] font-semibold leading-tight tracking-[-0.02em] text-text">
            平台运营
          </h1>
        </div>
        <AdminNav queueCount={row?.count ?? 0} />
        {children}
      </main>
    </>
  )
}
