import Link from 'next/link'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { ArrowRight } from 'lucide-react'
import { db } from '@/lib/db'
import { modelRequests, reviews, user } from '@/lib/db/schema'
import { getModelStats, getModelsWithMeta } from '@/lib/data'
import { formatDate } from '@/lib/format'
import { requireAdminPage } from '@/lib/session'
import { ModelIcon, StatusPill } from '@/components/ledger'
import { ModelDialog } from '@/components/admin/model-dialog'
import { getServerI18n } from '@/lib/i18n/server'

export default async function AdminModelsPage() {
  const [, { t, locale }] = await Promise.all([requireAdminPage(), getServerI18n()])
  const [all, stats, requests] = await Promise.all([
    getModelsWithMeta(),
    getModelStats(),
    db
      .select({
        id: modelRequests.id,
        name: modelRequests.name,
        vendor: modelRequests.vendor,
        createdAt: modelRequests.createdAt,
        requester: user.name,
      })
      .from(modelRequests)
      .leftJoin(user, eq(user.id, modelRequests.userId))
      .where(eq(modelRequests.status, 'pending'))
      .orderBy(desc(modelRequests.createdAt)),
  ])
  const reviewRows = requests.length
    ? await db
        .select({ id: reviews.id, targetId: reviews.targetId })
        .from(reviews)
        .where(
          and(
            eq(reviews.kind, 'model'),
            inArray(
              reviews.targetId,
              requests.map((r) => r.id),
            ),
          ),
        )
        .orderBy(desc(reviews.id))
    : []
  const reviewFor = (reqId: number) => reviewRows.find((r) => r.targetId === reqId)?.id
  const nextSort = Math.max(0, ...all.map((m) => m.sortOrder)) + 10

  return (
    <div className="flex flex-col gap-10 pt-8">
      <section className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">{t('平台模型')}</h2>
            <p className="text-[13px] text-text-muted">{t('停用的模型不会出现在公开页面，也不能提交新结果。')}</p>
          </div>
          <ModelDialog
            mode="create"
            draft={{
              id: '',
              name: '',
              vendor: '',
              icon: '',
              color: '#71717a',
              releaseDate: '',
              description: '',
              status: 'active',
              sortOrder: nextSort,
            }}
          />
        </div>
        <div className="panel scroll-slim overflow-x-auto">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>
                {[t('模型'), t('厂商'), t('发布日期 ↓'), t('状态')].map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
                <th scope="col" className="text-right">
                  {t('平台结果')}
                </th>
                <th scope="col">
                  <span className="sr-only">{t('操作')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {all.map((m) => (
                <tr key={m.id}>
                  <td>
                    <span className="flex items-center gap-3.5">
                      <span className="tile">
                        <ModelIcon model={m} size={18} />
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="flex items-center gap-2 text-[14px] font-medium text-text">
                          {m.name}
                          <span
                            title={t('品牌色 {color}', { color: m.color })}
                            className="size-2 rounded-full ring-1 ring-text/15"
                            style={{ background: m.color }}
                          />
                        </span>
                        <span className="font-mono text-[11.5px] text-text-dim">{m.id}</span>
                      </span>
                    </span>
                  </td>
                  <td className="text-text-muted">{m.vendor || '—'}</td>
                  <td className="tnum font-mono text-[12px] text-text-muted">{m.releaseDate || '—'}</td>
                  <td>
                    <StatusPill tone={m.status === 'active' ? 'success' : 'neutral'}>
                      {m.status === 'active' ? t('启用') : t('停用')}
                    </StatusPill>
                  </td>
                  <td className="tnum text-right font-mono">{stats.get(m.id)?.count ?? 0}</td>
                  <td className="text-right">
                    <ModelDialog mode="edit" draft={m} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">{t('待处理的新增申请')}</h2>
          <p className="text-[13px] text-text-muted">{t('AI 已完成查重预审，确认模型信息后即可上线。')}</p>
        </div>
        {requests.length ? (
          <ul className="panel divide-y divide-border">
            {requests.map((r) => {
              const reviewId = reviewFor(r.id)
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-[14px] font-medium text-text">{r.name}</span>
                    <span className="tnum text-[12px] text-text-dim">
                      {r.vendor || t('未填厂商')} · {r.requester ?? t('未知用户')} · {formatDate(r.createdAt, locale)}
                    </span>
                  </span>
                  {reviewId && (
                    <Link href={`/admin/reviews/${reviewId}`} className="btn btn-outline">
                      {t('去审核')}
                      <ArrowRight />
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="panel px-5 py-6 text-[13px] text-text-dim">{t('暂无待处理申请。')}</p>
        )}
      </section>
    </div>
  )
}
