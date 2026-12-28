import { Check, ChevronDown, RotateCcw, Shuffle, X } from 'lucide-react'
import { LedgerButton } from '@/components/form-bits'
import { Meter } from '@/components/ledger'
import { LAZY_MODELS, MODES, type Paper } from '@/lib/quick-check/questions'
import { OUTCOMES, type Attempt, type baseline, type Report } from '@/lib/quick-check/score'
import { cn } from '@/lib/utils'
import { SetupLabel } from './history'
import { useI18n } from '@/components/i18n/provider'

export type TestResult = {
  attempt: Attempt
  report: Report
  comparison: ReturnType<typeof baseline>
}

function Score({ score, count, label }: { score: number; count: number; label: string }) {
  return (
    <div className="relative grid size-28 shrink-0 place-content-center text-center">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full -rotate-90 fill-none stroke-[6]">
        <circle cx="50" cy="50" r="46" className="stroke-surface-strong" />
        <circle cx="50" cy="50" r="46" pathLength="100" strokeDasharray={`${score / count * 100} 100`} className="stroke-brand" />
      </svg>
      <span className="font-mono text-3xl font-medium tracking-tight">
        {score}<span className="text-base text-text-dim">/{count}</span>
      </span>
      <span className="text-xs text-text-dim">{label}</span>
    </div>
  )
}

/** What a lazy-mode score says about effort. The README has the calibration behind these ranges. */
function effortVerdict(missed: number) {
  if (!missed) return ['没有发现跳过思考', '实测中 high 及以上几乎都是满分，low 和 medium 从未满分。']
  if (missed === 1) return ['还不能确定', '有 1 题像是没思考就作答。各种强度都偶尔会这样，建议换一组再测。']
  return ['思考强度像是低于 high', `有 ${missed} 题像是没思考就作答：数字算错，或者不顾要求把计算写进了回复。实测中 low 和 medium 经常这样，high 最多只有 1 题。如果你用的就是 low、medium 或默认强度，这是正常结果。`]
}

function comparisonText({ attempt, comparison }: TestResult) {
  if (!attempt.model) return '填写模型名称后，即可与相同模式和配置的历史成绩对比。'
  if (!comparison) return '这是该配置的首次记录。下次选择相同模式和配置即可对比成绩。'
  const { count, mean } = comparison
  const previous = count === 1 ? `上次同配置得分为 ${mean}` : `同配置前 ${count} 次平均 ${Number(mean.toFixed(1))}`
  const delta = attempt.score - mean
  const change = delta === 0 ? '持平' : `${delta > 0 ? '高' : '低'} ${Number(Math.abs(delta).toFixed(1))} 分`
  return `${previous} 分，本次${change}。`
}

export function CheckReport({
  paper,
  result,
  onRetry,
}: {
  paper: Paper
  result: TestResult
  onRetry: (same: boolean) => void
}) {
  const { t, tv } = useI18n()
  const { attempt, report } = result
  const lazy = paper.mode === 'lazy'
  const count = paper.questions.length
  const missed = count - report.score
  const [verdict, reason]: [string, string] = !missed
    ? [t('没有发现跳过思考'), t('实测中 high 及以上几乎都是满分，low 和 medium 从未满分。')]
    : missed === 1
      ? [t('还不能确定'), t('有 1 题像是没思考就作答。各种强度都偶尔会这样，建议换一组再测。')]
      : [t('思考强度像是低于 high'), t('有 {count} 题像是没思考就作答：数字算错，或者不顾要求把计算写进了回复。实测中 low 和 medium 经常这样，high 最多只有 1 题。如果你用的就是 low、medium 或默认强度，这是正常结果。', { count: missed })]
  const comparisonText = !attempt.model
    ? t('填写模型名称后，即可与相同模式和配置的历史成绩对比。')
    : !result.comparison
      ? t('这是该配置的首次记录。下次选择相同模式和配置即可对比成绩。')
      : (() => {
          const { count: previousCount, mean } = result.comparison
          const previous = previousCount === 1
            ? t('上次同配置得分为 {score}', { score: mean })
            : t('同配置前 {count} 次平均 {score}', { count: previousCount, score: Number(mean.toFixed(1)) })
          const delta = attempt.score - mean
          const change = delta === 0
            ? t('持平')
            : t('{direction} {score} 分', { direction: delta > 0 ? t('高') : t('低'), score: Number(Math.abs(delta).toFixed(1)) })
          return t('{previous} 分，本次{change}。', { previous, change })
        })()
  const groups = lazy
    ? OUTCOMES.map((label) => ({ label, hits: report.marks.filter((mark) => mark.outcome === label).length, total: count }))
    : [...new Set(paper.questions.map((q) => q.topic))].map((label) => {
        const marks = report.marks.filter((_, i) => paper.questions[i].topic === label)
        return { label, hits: marks.filter((mark) => mark.correct).length, total: marks.length }
      })
  return (
    <div className="grid animate-rise items-start gap-5 lg:grid-cols-[minmax(20rem,2fr)_minmax(0,3fr)]">
      <section className="panel p-5 sm:p-6" aria-label={t('本次成绩')}>
        <div className="flex items-center gap-5" role="status">
          <Score score={report.score} count={count} label={lazy ? t('通过题数') : t('答对题数')} />
          <div className="min-w-0">
            <p className="mb-2 flex flex-wrap items-center gap-x-2 text-xs text-text-dim">
              {tv(MODES[paper.mode].label)} <span className="font-mono">{paper.id}</span>
            </p>
            <SetupLabel setup={attempt} />
          </div>
        </div>
        {lazy && (
          <div className="mt-5 text-[13px] leading-relaxed text-text-muted">
            <p className="mb-1 text-base font-semibold text-text">{verdict}</p>
            <p>{reason}</p>
            <p className="mt-1.5 text-xs text-text-dim">{t('依据来自 API 实测，仅适用于 {models}，网页版对话未测过。', { models: LAZY_MODELS })}</p>
          </div>
        )}
        <p className="mt-5 rounded-xl bg-surface p-3.5 text-[13px] leading-relaxed text-text-muted">
          {comparisonText}
        </p>
        <div className="my-6 space-y-4">
          {groups.map(({ label, hits, total }) => (
            <div key={label} className="flex items-center gap-4 text-[13px]">
              <span className={cn('shrink-0', lazy && 'w-26')}>{lazy ? tv(label) : label}</span>
              <Meter tone="pending" share={hits / total} />
              <span className="font-mono text-xs text-text-muted">{hits}/{total}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <LedgerButton className="h-10" onClick={() => onRetry(true)}><RotateCcw /> {t('同卷复测')}</LedgerButton>
          <LedgerButton className="h-10" variant="solid" onClick={() => onRetry(false)}><Shuffle /> {t('换一组复测')}</LedgerButton>
        </div>
      </section>

      <section className="panel min-w-0 px-5 sm:px-6">
        <div className="flex items-center justify-between gap-2 py-5">
          <h2 className="text-base font-semibold">{t('逐题解析')}</h2>
          <span className="text-xs text-text-dim">{lazy ? t('只给出正确数字才算通过') : t('每题 1 分，答案与类型均须匹配')}</span>
        </div>
        {report.note && <p className="mb-4 rounded-lg bg-warning/8 px-3 py-2 text-[13px] leading-relaxed text-warning">{report.note}</p>}
        {paper.questions.map((q, i) => {
          const { correct, given, outcome } = report.marks[i]
          const Icon = correct ? Check : X
          return (
            <details key={q.key} open={!correct} className="group border-t border-border">
              <summary className="flex cursor-pointer list-none items-center gap-2.5 py-4 text-sm [&::-webkit-details-marker]:hidden">
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', correct ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning')}>
                  <Icon className="size-3.5" />
                  <span className="sr-only">{correct ? t('正确') : t('错误')}</span>
                </span>
                <span className="font-mono text-xs text-text-dim">{q.key}</span>
                <span className="font-medium">{q.title}</span>
                <span className={cn('ml-auto text-xs text-text-dim', !outcome && 'max-sm:hidden')}>{outcome ? tv(outcome) : q.topic}</span>
                <ChevronDown className={cn('size-4 shrink-0 text-text-dim transition-transform group-open:rotate-180', !outcome && 'max-sm:ml-auto')} />
              </summary>
              <div className="pb-5 text-[13px] leading-relaxed text-text-muted sm:pl-8.5">
                <dl className="mb-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg bg-surface px-3.5 py-3">
                  <dt>{t('模型回答')}</dt>
                  <dd className={cn('font-mono whitespace-pre-wrap wrap-anywhere', !correct && 'text-warning')}>{given ?? t('未作答')}</dd>
                  <dt>{t('正确答案')}</dt>
                  <dd className="font-mono wrap-anywhere text-success">{JSON.stringify(q.answer)}</dd>
                </dl>
                <p className="mb-2 whitespace-pre-wrap wrap-anywhere text-text-dim">{q.body}</p>
                <p className="wrap-anywhere">{q.explanation}</p>
              </div>
            </details>
          )
        })}
      </section>
    </div>
  )
}
