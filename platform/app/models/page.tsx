import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ModelIcon, PageIntro } from '@/components/ledger'
import { ModelRequestDialog } from '@/components/workspace/model-request-dialog'
import { getActiveModels, getModelStats, getModelsWithMeta } from '@/lib/data'
import { formatDuration } from '@/lib/format'
import { getViewer } from '@/lib/session'

export const metadata: Metadata = { title: '模型' }
export const dynamic = 'force-dynamic'

export default async function ModelsPage() {
  const [viewer, active, all, stats] = await Promise.all([
    getViewer(),
    getActiveModels(),
    getModelsWithMeta(),
    getModelStats(),
  ])
  const activeIds = new Set(active.map((m) => m.id))
  const rows = all.filter((m) => activeIds.has(m.id))

  return (
    <>
      <SiteHeader />
      <main className="container pb-16">
        <PageIntro
          eyebrow="Models · 平台模型"
          title="模型由平台统一提供"
          description="所有结果都必须对应以下模型之一。没有找到想测的模型？提交新增申请，AI 预审后由管理员确认上线。"
        >
          {viewer ? (
            <ModelRequestDialog />
          ) : (
            <Link
              href="/sign-in?next=/models"
              className="inline-flex h-8 items-center bg-text px-3 text-[12.5px] font-medium text-bg hover:opacity-85"
            >
              登录后申请新增模型
            </Link>
          )}
        </PageIntro>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="eyebrow py-3 pr-4 font-normal">
                  模型
                </th>
                <th scope="col" className="eyebrow py-3 pr-4 font-normal">
                  厂商
                </th>
                <th scope="col" className="eyebrow py-3 pr-4 font-normal">
                  发布
                </th>
                <th scope="col" className="eyebrow py-3 pr-4 text-right font-normal">
                  平台结果
                </th>
                <th scope="col" className="eyebrow py-3 pr-4 text-right font-normal">
                  平均用时
                </th>
                <th scope="col" className="eyebrow py-3 font-normal">
                  说明
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const s = stats.get(m.id)
                return (
                  <tr key={m.id} className="border-b border-border align-top">
                    <td className="py-4 pr-4">
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-surface text-text">
                          <ModelIcon model={m} size={16} />
                        </span>
                        <span className="flex flex-col gap-0.5">
                          <span className="text-[14px] font-medium text-text">{m.name}</span>
                          <span className="font-mono text-[11px] text-text-dim">{m.id}</span>
                        </span>
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-[13px] text-text-muted">{m.vendor || '—'}</td>
                    <td className="tnum py-4 pr-4 font-mono text-[12px] text-text-muted">{m.releaseDate || '—'}</td>
                    <td className="tnum py-4 pr-4 text-right font-mono text-[13px] text-text">{s?.count ?? 0}</td>
                    <td className="tnum py-4 pr-4 text-right font-mono text-[13px] text-text">
                      {s ? formatDuration(s.avgSec) : '—'}
                    </td>
                    <td className="max-w-[36ch] py-4 text-[13px] leading-relaxed text-text-muted">
                      {m.description || '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
