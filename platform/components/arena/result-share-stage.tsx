'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronRight, Columns2, Info } from 'lucide-react'
import type { BoardResult, PreviewPrompt } from '@/lib/data'
import type { ResultView } from '@/lib/result-access'
import { EFFORT_LABEL, SITE_NAME, type Effort } from '@/lib/constants'
import { formatDate, formatDuration } from '@/lib/format'
import { shortId } from '@/lib/public-id'
import { cn } from '@/lib/utils'
import { LedgerButton } from '@/components/form-bits'
import { EffortBadge, ModelIcon, OrbitSpinner, PlaceholderThumb, StatusPill } from '@/components/ledger'
import { PromptText } from './board-data'
import { PreviewModal } from './preview-modal'
import { RenderFrame } from './render-frame'
import { ShareButton } from './share-button'
import { usePreview } from './use-preview'
import { useI18n } from '@/components/i18n/provider'
import { LanguageToggle } from '@/components/language-toggle'

export function ResultShareStage({
  result,
  shareTitle,
  runs,
}: {
  result: ResultView
  shareTitle: string
  runs?: BoardResult[]
}) {
  const { t, tv, locale } = useI18n()
  const [details, setDetails] = useState(false)
  const [showText, setShowText] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [thumbFailed, setThumbFailed] = useState(false)
  const promptTitle = result.promptHidden ? t('未公开提示词') : result.promptTitle
  const authorName = result.authorNameKey ? t(result.authorNameKey) : result.authorName
  const prompt: PreviewPrompt | undefined = runs && {
    title: promptTitle,
    summary: result.promptSummary,
    category: result.promptCategory,
    status: 'approved',
    results: runs,
  }
  const { preview, open, change, close } = usePreview(prompt, true)

  const duration = formatDuration(result.durationSec)

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-stage">
      <header className="flex h-13 shrink-0 items-center gap-2 border-b border-border bg-panel px-2.5 sm:gap-3 sm:px-4">
        <Link
          href="/"
          title={t('返回 {site}', { site: SITE_NAME })}
          className="inline-flex shrink-0 items-center gap-2 rounded-md py-1 pr-1 text-text transition-opacity hover:opacity-80"
        >
          <img src="/icon.svg" alt={SITE_NAME} width={22} height={22} className="block size-[22px] object-contain" />
          <span className="hidden text-[14px] font-semibold tracking-[-0.015em] md:inline">{SITE_NAME}</span>
        </Link>
        <span aria-hidden="true" className="h-4 w-px shrink-0 bg-border" />

        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <ModelIcon model={result.model} size={18} />
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[13px] leading-tight font-semibold text-text">{result.model.name}</span>
              <EffortBadge effort={result.effort} />
              {!result.isPublic && (
                <StatusPill className="shrink-0" tone="neutral">
                  {t('未公开')}
                </StatusPill>
              )}
            </div>
            <span title={promptTitle} className="truncate text-[11.5px] leading-tight text-text-dim">
              {promptTitle}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <LedgerButton
            aria-label={t('详情')}
            aria-pressed={details}
            variant={details ? 'solid' : 'outline'}
            className="h-8 px-2.5 text-[12.5px]"
            onClick={() => setDetails((v) => !v)}
          >
            <Info />
            <span className="hidden sm:inline">{t('详情')}</span>
          </LedgerButton>
          {prompt && (
            <LedgerButton
              className="h-8 px-2.5 text-[12.5px]"
              aria-label={t('对比同题的 {count} 份结果', { count: prompt.results.length })}
              title={t('对比同题的 {count} 份结果', { count: prompt.results.length })}
              onClick={() => {
                // The page under the comparison stops running and loads again afterwards.
                setLoaded(false)
                open({ id: result.id, compare: true })
              }}
            >
              <Columns2 />
              <span className="hidden sm:inline">{t('对比')}</span>
            </LedgerButton>
          )}
          {result.isPublic && (
            <ShareButton id={result.id} title={shareTitle} className="h-8 px-2.5 text-[12.5px]">
              <span className="hidden sm:inline">{t('分享')}</span>
            </ShareButton>
          )}
          <a
            href={`/render/${result.id}`}
            target="_blank"
            rel="noreferrer"
            aria-label={t('打开原始页面')}
            title={t('新窗口打开原始 HTML')}
            className="btn btn-ghost size-8 px-0"
          >
            <ArrowUpRight className="size-4!" />
          </a>
          <LanguageToggle className="h-8 [&_button]:h-7 [&_button]:px-1.5" />
        </div>
      </header>

      {details && (
        <div className="scroll-slim max-h-[52%] shrink-0 overflow-y-auto border-b border-border bg-panel/95 px-4 py-3.5 text-[13px]">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              [t('生成用时'), duration],
              [t('思考强度'), tv(EFFORT_LABEL[result.effort as Effort] || result.effort || '—')],
              ['Harness', result.agent || '—'],
              ['Provider', result.provider || '—'],
              [t('提交者'), `${authorName} · ${shortId(result.id)}`],
              [t('提交时间'), formatDate(result.createdAt, locale)],
            ].map(([label, value]) => (
              <div key={String(label)} className="min-w-0">
                <dt className="eyebrow">{label}</dt>
                <dd className="tnum mt-0.5 text-[13px] break-words text-text">{value}</dd>
              </div>
            ))}
          </dl>
          {result.notes && (
            <div className="mt-3 border-t border-border pt-3">
              <span className="eyebrow">{t('备注')}</span>
              <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-text-muted">{result.notes}</p>
            </div>
          )}
          {(result.isPublic || result.promptBody) && (
            <details
              className="group mt-3 border-t border-border pt-3"
              open={showText}
              onToggle={(event) => setShowText(event.currentTarget.open)}
            >
              <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[12.5px] font-medium text-text [&::-webkit-details-marker]:hidden">
                <ChevronRight className="size-3.5 text-text-dim transition-transform duration-200 group-open:rotate-90" />
                {t('提示词 · {title}', { title: promptTitle })}
                {result.promptCategory && (
                  <span className="ml-1 font-normal text-text-dim">({tv(result.promptCategory)})</span>
                )}
              </summary>
              {result.promptSummary && result.promptSummary !== result.promptTitle && (
                <p className="mt-2 text-[12.5px] text-text-muted">{result.promptSummary}</p>
              )}
              {showText && (
                <PromptText
                  id={result.promptId}
                  initialBody={result.promptBody}
                  className="mt-2 max-h-60 overflow-auto rounded-lg border border-border bg-surface/70 p-3.5 font-mono text-[12px] leading-relaxed break-words whitespace-pre-wrap text-text-muted"
                />
              )}
            </details>
          )}
        </div>
      )}

      <main className="relative min-h-0 flex-1 overflow-hidden bg-stage">
        {result.hasThumbnail && !thumbFailed ? (
          <img
            src={`/thumbnail/${result.id}`}
            alt={shareTitle}
            width={640}
            height={400}
            onError={() => setThumbFailed(true)}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          !loaded && <PlaceholderThumb color={result.model.color} className="absolute inset-0 size-full" />
        )}
        {!preview && (
          <RenderFrame
            id={result.id}
            title={shareTitle}
            onLoad={() => setLoaded(true)}
            className={cn(
              'relative z-1 block size-full border-0 bg-white transition-opacity duration-300',
              loaded ? 'opacity-100' : 'opacity-0',
            )}
          />
        )}
        {!loaded && (
          <div className="pointer-events-none absolute inset-0 z-2 grid place-items-center">
            <span className="grid size-20 place-items-center rounded-full bg-panel/75 text-text shadow-pop backdrop-blur-xl">
              <OrbitSpinner label={t('加载中')} />
            </span>
          </div>
        )}
      </main>
      {prompt && preview && (
        <PreviewModal
          prompt={prompt}
          initialId={preview.id}
          compare={preview.compare}
          showStatus={false}
          onChange={change}
          onClose={close}
        />
      )}
    </div>
  )
}
