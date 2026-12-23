import { Check, ChevronDown, RotateCcw, Shuffle, X } from 'lucide-react'
import { LedgerButton } from '@/components/form-bits'
import { Meter } from '@/components/ledger'
import { MODES, type Paper } from '@/lib/quick-check/questions'
import type { Attempt, baseline, Report } from '@/lib/quick-check/score'
import { cn } from '@/lib/utils'
import { SetupLabel } from './history'

export type TestResult = {
  attempt: Attempt
  report: Report
  comparison: ReturnType<typeof baseline>
}

function Score({ score, count }: { score: number; count: number }) {
  return (
    <div className="relative grid size-28 shrink-0 place-content-center text-center">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full -rotate-90 fill-none stroke-[6]">
        <circle cx="50" cy="50" r="46" className="stroke-surface-strong" />
        <circle cx="50" cy="50" r="46" pathLength="100" strokeDasharray={`${score / count * 100} 100`} className="stroke-brand" />
      </svg>
      <span className="font-mono text-3xl font-medium tracking-tight">
        {score}<span className="text-base text-text-dim">/{count}</span>
      </span>
      <span className="text-xs text-text-dim">答对题数</span>
    </div>
  )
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
  const { attempt, report } = result
  const topics = [...new Set(paper.questions.map((q) => q.topic))]
  return (
    <div className="grid animate-rise items-start gap-5 lg:grid-cols-[minmax(20rem,2fr)_minmax(0,3fr)]">
      <section className="panel p-5 sm:p-6" aria-label="本次成绩">
        <div className="flex items-center gap-5" role="status">
          <Score score={report.score} count={paper.questions.length} />
          <div className="min-w-0">
            <p className="mb-2 flex flex-wrap items-center gap-x-2 text-xs text-text-dim">
              {MODES[paper.mode].label} <span className="font-mono">{paper.id}</span>
            </p>
            <SetupLabel setup={attempt} />
          </div>
        </div>
        <p className="mt-5 rounded-xl bg-surface p-3.5 text-[13px] leading-relaxed text-text-muted">
          {comparisonText(result)}
        </p>
        <div className="my-6 space-y-4">
          {topics.map((topic) => {
            const marks = report.marks.filter((_, i) => paper.questions[i].topic === topic)
            const hits = marks.filter((mark) => mark.correct).length
            return (
              <div key={topic} className="flex items-center gap-4 text-[13px]">
                <span className="shrink-0">{topic}</span>
                <Meter tone="pending" share={hits / marks.length} />
                <span className="font-mono text-xs text-text-muted">{hits}/{marks.length}</span>
              </div>
            )
          })}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <LedgerButton className="h-10" onClick={() => onRetry(true)}><RotateCcw /> 同卷复测</LedgerButton>
          <LedgerButton className="h-10" variant="solid" onClick={() => onRetry(false)}><Shuffle /> 换一组复测</LedgerButton>
        </div>
      </section>

      <section className="panel min-w-0 px-5 sm:px-6">
        <div className="flex items-center justify-between gap-2 py-5">
          <h2 className="text-base font-semibold">逐题解析</h2>
          <span className="text-xs text-text-dim">每题 1 分，答案与类型均须匹配</span>
        </div>
        {report.note && <p className="mb-4 rounded-lg bg-warning/8 px-3 py-2 text-[13px] leading-relaxed text-warning">{report.note}</p>}
        {paper.questions.map((q, i) => {
          const { correct, given } = report.marks[i]
          const Icon = correct ? Check : X
          return (
            <details key={q.key} open={!correct} className="group border-t border-border">
              <summary className="flex cursor-pointer list-none items-center gap-2.5 py-4 text-sm [&::-webkit-details-marker]:hidden">
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', correct ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning')}>
                  <Icon className="size-3.5" />
                  <span className="sr-only">{correct ? '正确' : '错误'}</span>
                </span>
                <span className="font-mono text-xs text-text-dim">{q.key}</span>
                <span className="font-medium">{q.title}</span>
                <span className="ml-auto text-xs text-text-dim max-sm:hidden">{q.topic}</span>
                <ChevronDown className="size-4 shrink-0 text-text-dim transition-transform group-open:rotate-180 max-sm:ml-auto" />
              </summary>
              <div className="pb-5 text-[13px] leading-relaxed text-text-muted sm:pl-8.5">
                <dl className="mb-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg bg-surface px-3.5 py-3">
                  <dt>模型回答</dt>
                  <dd className={cn('font-mono wrap-anywhere', !correct && 'text-warning')}>{given ?? '未作答'}</dd>
                  <dt>正确答案</dt>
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
