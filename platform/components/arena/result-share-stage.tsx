'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, ChevronRight, Info, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import type { ResultView } from '@/lib/result-access'
import { EFFORT_LABEL, PLATFORM_STATUS_LABEL, SITE_NAME, type Effort } from '@/lib/constants'
import { formatDate, formatDuration, formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { LedgerButton } from '@/components/form-bits'
import { EffortBadge, ModelIcon, OrbitSpinner, PlaceholderThumb, StatusPill, platformTone } from '@/components/ledger'

export function ResultShareStage({
  result,
  shareTitle,
  shareUrl,
}: {
  result: ResultView
  shareTitle: string
  shareUrl: string
}) {
  const [details, setDetails] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [thumbFailed, setThumbFailed] = useState(false)
  const [copied, setCopied] = useState(false)

  const duration = formatDuration(result.durationSec)
  const over = result.durationSec > result.timeLimitSec

  async function copyLink() {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/r/${result.id}` : shareUrl
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success('已复制分享链接')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('无法访问剪贴板，请直接复制浏览器地址栏链接')
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-stage">
      <header className="flex h-13 shrink-0 items-center gap-2 border-b border-border bg-panel px-2.5 sm:gap-3 sm:px-4">
        <Link
          href="/"
          title={`返回 ${SITE_NAME}`}
          className="inline-flex shrink-0 items-center gap-2 rounded-md py-1 pr-1 text-text transition-opacity hover:opacity-80"
        >
          <img src="/logo.png" alt={SITE_NAME} width={22} height={22} className="block size-[22px] object-contain" />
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
                <StatusPill className="hidden sm:inline-flex" tone={platformTone(result.status)}>
                  {PLATFORM_STATUS_LABEL[result.status]}
                </StatusPill>
              )}
            </div>
            <span title={result.promptTitle} className="truncate text-[11.5px] leading-tight text-text-dim">
              {result.promptTitle}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <LedgerButton
            aria-pressed={details}
            variant={details ? 'solid' : 'outline'}
            className="h-8 px-2.5 text-[12.5px]"
            onClick={() => setDetails((v) => !v)}
          >
            <Info />
            <span className="hidden sm:inline">详情</span>
          </LedgerButton>
          {result.isPublic && (
            <LedgerButton
              variant="outline"
              className="h-8 px-2.5 text-[12.5px]"
              onClick={copyLink}
              title="复制分享链接"
            >
              {copied ? <Check className="text-success" /> : <Share2 />}
              <span className="hidden sm:inline">{copied ? '已复制' : '分享'}</span>
            </LedgerButton>
          )}
          <a
            href={`/render/${result.id}`}
            target="_blank"
            rel="noreferrer"
            aria-label="打开原始页面"
            title="新窗口打开原始 HTML"
            className="btn btn-ghost size-8 px-0"
          >
            <ArrowUpRight className="size-4!" />
          </a>
        </div>
      </header>

      {details && (
        <div className="scroll-slim max-h-[52%] shrink-0 overflow-y-auto border-b border-border bg-panel/95 px-4 py-3.5 text-[13px]">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              [
                '生成用时 / 时限',
                <span key="time" className={cn(over && 'text-destructive')}>
                  {duration} / {formatLimit(result.timeLimitSec)}
                </span>,
              ],
              ['思考强度', EFFORT_LABEL[result.effort as Effort] || result.effort || '—'],
              ['Harness', result.agent || '—'],
              ['Provider', result.provider || '—'],
              ['提交者', `${result.authorName} · #${result.id}`],
              ['提交时间', formatDate(result.createdAt)],
            ].map(([label, value]) => (
              <div key={String(label)} className="min-w-0">
                <dt className="eyebrow">{label}</dt>
                <dd className="tnum mt-0.5 text-[13px] break-words text-text">{value}</dd>
              </div>
            ))}
          </dl>
          {result.notes && (
            <div className="mt-3 border-t border-border pt-3">
              <span className="eyebrow">备注</span>
              <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-text-muted">{result.notes}</p>
            </div>
          )}
          <details className="group mt-3 border-t border-border pt-3">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[12.5px] font-medium text-text [&::-webkit-details-marker]:hidden">
              <ChevronRight className="size-3.5 text-text-dim transition-transform duration-200 group-open:rotate-90" />
              提示词 · {result.promptTitle}
              {result.promptCategory && (
                <span className="ml-1 font-normal text-text-dim">({result.promptCategory})</span>
              )}
            </summary>
            {result.promptSummary && result.promptSummary !== result.promptTitle && (
              <p className="mt-2 text-[12.5px] text-text-muted">{result.promptSummary}</p>
            )}
            <pre className="mt-2 max-h-60 overflow-auto rounded-lg border border-border bg-surface/70 p-3.5 font-mono text-[12px] leading-relaxed whitespace-pre-wrap text-text-muted">
              {result.promptBody}
            </pre>
          </details>
        </div>
      )}

      <main className="relative min-h-0 flex-1 overflow-hidden bg-stage">
        {result.hasThumbnail && !thumbFailed ? (
          <img
            src={`/thumbnail/${result.id}?format=jpg`}
            alt={shareTitle}
            width={640}
            height={400}
            onError={() => setThumbFailed(true)}
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          !loaded && <PlaceholderThumb color={result.model.color} className="absolute inset-0 size-full" />
        )}
        <iframe
          title={shareTitle}
          src={`/render/${result.id}`}
          sandbox="allow-scripts allow-pointer-lock allow-modals allow-popups"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          className={cn(
            'relative z-1 block size-full border-0 bg-white transition-opacity duration-300',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
        />
        {!loaded && (
          <div className="pointer-events-none absolute inset-0 z-2 grid place-items-center">
            <span className="grid size-20 place-items-center rounded-full bg-panel/75 text-text shadow-pop backdrop-blur-xl">
              <OrbitSpinner />
            </span>
          </div>
        )}
      </main>
    </div>
  )
}
