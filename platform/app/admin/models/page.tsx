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

export default async function AdminModelsPage() {
  await requireAdminPage()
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
    <div className="flex flex-col gap-10 pt-6">
      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-[16px] font-semibold text-text">平台模型</h2>
            <p className="text-[13px] text-text-muted">停用的模型不会出现在公开页面，也不能提交新结果。</p>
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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border">
                {['发布日期 ↓', '模型', '厂商', '状态', '平台结果', ''].map((h, i) => (
                  <th key={i} scope="col" className="eyebrow py-3 pr-4 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {all.map((m) => (
                <tr key={m.id} className="border-b border-border">
                  <td className="tnum py-3 pr-4 font-mono text-[12px] text-text-dim">{m.releaseDate || '—'}</td>
                  <td className="py-3 pr-4">
                    <span className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center border border-border text-text"
                        style={{ boxShadow: `inset 0 -2px 0 ${m.color}` }}
                      >
                        <ModelIcon model={m} size={16} />
                      </span>
                      <span className="flex flex-col">
                        <span className="text-[13.5px] font-medium text-text">{m.name}</span>
                        <span className="font-mono text-[11px] text-text-dim">{m.id}</span>
                      </span>
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-[13px] text-text-muted">{m.vendor || '—'}</td>
                  <td className="py-3 pr-4">
                    <StatusPill tone={m.status === 'active' ? 'success' : 'neutral'}>
                      {m.status === 'active' ? '启用' : '停用'}
                    </StatusPill>
                  </td>
                  <td className="tnum py-3 pr-4 font-mono text-[13px] text-text">{stats.get(m.id)?.count ?? 0}</td>
                  <td className="py-3 text-right">
                    <ModelDialog mode="edit" draft={m} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-[16px] font-semibold text-text">待处理的新增申请</h2>
          <p className="text-[13px] text-text-muted">AI 已完成查重预审，确认模型信息后即可上线。</p>
        </div>
        {requests.length ? (
          <ul className="flex flex-col border-t border-border">
            {requests.map((r) => {
              const reviewId = reviewFor(r.id)
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-4 border-b border-border py-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[13.5px] font-medium text-text">{r.name}</span>
                    <span className="font-mono text-[11px] text-text-dim">
                      {r.vendor || '未填厂商'} · {r.requester ?? '未知用户'} · {formatDate(r.createdAt)}
                    </span>
                  </span>
                  {reviewId && (
                    <Link
                      href={`/admin/reviews/${reviewId}`}
                      className="inline-flex h-8 items-center gap-1 border border-border px-3 text-[12.5px] text-text-muted hover:border-border-strong hover:text-text"
                    >
                      去审核
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="border-t border-border py-6 text-[13px] text-text-dim">暂无待处理申请。</p>
        )}
      </section>
    </div>
  )
}
