import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { ModelIcon, PageIntro } from '@/components/ledger'
import { ModelRequestDialog } from '@/components/workspace/model-request-dialog'
import { getModelStats, getModelsWithMeta } from '@/lib/data'
import { formatDuration } from '@/lib/format'
import { getViewer } from '@/lib/session'
import { SITE_NAME } from '@/lib/constants'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'
import { getServerI18n } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getServerI18n()
  const description = t('查看平台收录的全部大模型、厂商、发布日期、已上架结果数与平均生成用时，支持申请新增模型。')
  const title = `${t('模型')} · ${SITE_NAME}`
  return {
    title: t('模型'),
    description,
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      siteName: SITE_NAME,
      url: `${SITE_URL}/models`,
      title,
      description,
      images: [{ ...DEFAULT_OG_IMAGE, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  }
}
export const dynamic = 'force-dynamic'

export default async function ModelsPage() {
  const { t } = await getServerI18n()
  const [viewer, all, stats] = await Promise.all([getViewer(), getModelsWithMeta(), getModelStats()])
  const rows = all.filter((m) => m.status === 'active')

  return (
    <>
      <SiteHeader />
      <main className="container overflow-x-clip pb-16">
        <PageIntro
          title={t('模型由平台统一提供')}
          description={t('所有结果都必须对应以下模型之一。没有找到想测的模型？提交新增申请，AI 预审后由管理员确认上线。')}
        >
          {viewer ? (
            <ModelRequestDialog />
          ) : (
            <Link href="/sign-in?next=/models" className="btn btn-solid">
              {t('登录后申请新增模型')}
            </Link>
          )}
        </PageIntro>

        <div className="panel scroll-slim animate-rise overflow-x-auto [animation-delay:140ms]">
          <table className="data-table min-w-[820px]">
            <thead>
              <tr>
                <th scope="col">{t('模型')}</th>
                <th scope="col">{t('厂商')}</th>
                <th scope="col" aria-sort="descending">
                  {t('发布日期 ↓')}
                </th>
                <th scope="col" className="text-right">
                  {t('平台结果')}
                </th>
                <th scope="col" className="text-right">
                  {t('平均用时')}
                </th>
                <th scope="col">{t('说明')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const s = stats.get(m.id)
                return (
                  <tr key={m.id}>
                    <td>
                      <span className="flex items-center gap-3.5">
                        <span className="tile">
                          <ModelIcon model={m} size={18} />
                        </span>
                        <span className="flex flex-col gap-0.5 whitespace-nowrap">
                          <span className="text-[14px] font-medium text-text">{m.name}</span>
                          <span className="font-mono text-[11.5px] text-text-dim">{m.id}</span>
                        </span>
                      </span>
                    </td>
                    <td className="text-text-muted">{m.vendor || '—'}</td>
                    <td className="tnum font-mono text-[12px] whitespace-nowrap text-text-muted">
                      {m.releaseDate || '—'}
                    </td>
                    <td className="tnum text-right font-mono">{s?.count ?? 0}</td>
                    <td className="tnum text-right font-mono">{s ? formatDuration(s.avgSec) : '—'}</td>
                    <td className="max-w-[36ch] leading-relaxed text-text-muted">{m.description || '—'}</td>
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
