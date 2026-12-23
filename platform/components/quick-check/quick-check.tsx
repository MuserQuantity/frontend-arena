'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ChevronDown, ClipboardPaste, Clock3, Layers, Link2, LockKeyhole, Shuffle, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { CopyButton } from '@/components/copy-button'
import { ErrorNote, Field, LedgerButton, Segmented } from '@/components/form-bits'
import { PageIntro } from '@/components/ledger'
import { SuggestInput } from '@/components/searchable-select'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EFFORT_LABEL, EFFORTS, HARNESS_SUGGESTIONS, PROVIDER_SUGGESTIONS } from '@/lib/constants'
import { MODES, makePaper, newPaperId, type Mode, type Paper } from '@/lib/quick-check/questions'
import { baseline, grade, type Setup } from '@/lib/quick-check/score'
import { cn } from '@/lib/utils'
import { CheckHistory, useCheckHistory } from './history'
import { CheckReport, type TestResult } from './report'

const MODE_OPTIONS = (['quick', 'deep'] as const).map((value) => ({
  value,
  label: `${MODES[value].label} · ${MODES[value].count} 题`,
  icon: value === 'quick' ? Zap : Layers,
}))
const EFFORT_OPTIONS = EFFORTS.map((value) => ({ value, label: EFFORT_LABEL[value] }))

function PromptPanel({ paper }: { paper: Paper }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <section className="panel flex min-w-0 flex-col" aria-labelledby="check-prompt">
      <div className="flex items-center justify-between gap-2 px-5 py-4 sm:px-6">
        <h2 id="check-prompt" className="flex items-center gap-2.5 text-base font-semibold">
          <span aria-hidden="true" className="font-mono text-sm text-brand">01</span> 测试提示词
        </h2>
        <CopyButton text={paper.prompt} variant="solid" className="h-9 px-4">复制提示词</CopyButton>
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="check-questions"
        onClick={() => setExpanded(!expanded)}
        className="group mx-5 mb-4 flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2.5 text-left text-[13px] text-text-muted sm:mx-6 md:hidden"
      >
        {expanded ? '收起提示词' : `查看完整提示词 · ${paper.questions.length} 题`}
        <ChevronDown className="size-4 transition-transform group-aria-expanded:rotate-180" />
      </button>
      <div
        id="check-questions"
        tabIndex={0}
        role="region"
        aria-label="完整提示词"
        className={cn(
          'scroll-slim mx-1 mb-2 h-80 overflow-y-auto rounded-xl px-4 text-[13.5px] leading-[1.75] text-text-muted outline-offset-[-2px] [mask-image:linear-gradient(black_calc(100%-1rem),transparent)] sm:px-5 md:h-0 md:min-h-80 md:flex-auto',
          !expanded && 'max-md:hidden',
        )}
      >
        <p className="rounded-xl bg-surface px-4 py-3">{paper.instructions}</p>
        {paper.questions.map(({ key, topic, body }) => {
          const [question, ...code] = body.split('\n')
          return (
            <div key={key} className="border-b border-border py-4 last:border-0">
              <p className="mb-1.5 font-medium text-text">
                <span className="mr-2 font-mono text-[12.5px] text-brand">{key}.</span>{topic}
              </p>
              <p className="wrap-anywhere">{question}</p>
              {code.length > 0 && (
                <pre className="mt-2 rounded-lg bg-surface p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere">
                  {code.join('\n')}
                </pre>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function SetupFields({
  modelNames,
  setup,
  onChange,
}: {
  modelNames: string[]
  setup: Setup
  onChange: (next: Setup) => void
}) {
  const [expanded, setExpanded] = useState(false)
  function suggestion(field: 'model' | 'provider' | 'agent', label: string, placeholder: string, items: string[]) {
    return (
      <Field htmlFor={`check-${field}`} label={label} className="gap-1.5">
        <SuggestInput
          id={`check-${field}`}
          required={false}
          suggestions={items}
          placeholder={placeholder}
          maxLength={80}
          value={setup[field]}
          onValueChange={(value) => onChange({ ...setup, [field]: value })}
        />
      </Field>
    )
  }

  return (
    <fieldset className="mt-3 min-w-0 md:mt-5">
      <legend className="mb-3 flex items-center gap-2 text-sm font-medium max-md:sr-only">
        测试配置 <span className="text-xs font-normal text-text-dim">选填，用于对比历史成绩</span>
      </legend>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="check-config"
        onClick={() => setExpanded(!expanded)}
        className="group flex w-full items-center gap-2 py-2 text-sm font-medium md:hidden"
      >
        <span className="shrink-0">测试配置</span>
        <span className="truncate text-xs font-normal text-text-dim">{setup.model || '选填，用于对比历史成绩'}</span>
        <ChevronDown className="ml-auto size-4 shrink-0 text-text-dim transition-transform group-aria-expanded:rotate-180" />
      </button>
      <div id="check-config" className={cn('grid grid-cols-2 gap-3 max-md:mt-2 max-[360px]:grid-cols-1', !expanded && 'max-md:hidden')}>
        {suggestion('model', '模型', '选择或输入名称', modelNames)}
        <Field htmlFor="check-effort" label="思考强度" className="gap-1.5">
          <Select
            items={EFFORT_OPTIONS}
            value={setup.effort}
            onValueChange={(effort) => onChange({ ...setup, effort: effort ?? 'default' })}
          >
            <SelectTrigger id="check-effort"><SelectValue /></SelectTrigger>
            <SelectContent>
              {EFFORT_OPTIONS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        {suggestion('provider', '服务商', '如官方 API', PROVIDER_SUGGESTIONS)}
        {suggestion('agent', '工具 / Harness', '如网页版对话', HARNESS_SUGGESTIONS)}
      </div>
    </fieldset>
  )
}

export function QuickCheck({ initialId, modelNames }: { initialId: string; modelNames: string[] }) {
  const [id, setId] = useState(initialId)
  const paper = useMemo(() => makePaper(id), [id])
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')
  const [setup, setSetup] = useState<Setup>({ model: '', provider: '', agent: '', effort: 'default' })
  const [result, setResult] = useState<TestResult | null>(null)
  const { attempts, temporary, save } = useCheckHistory()
  const input = useRef<HTMLTextAreaElement>(null)

  // Keep the same questions across a reload or a trip to another app, without putting answers in the URL.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('paper') === id) return
    url.searchParams.set('paper', id)
    window.history.replaceState(null, '', url)
  }, [id])

  function start(next: string, config?: Setup) {
    if (reply.trim() && !window.confirm('切换试卷会清空还未检测的回答，确定继续吗？')) return false
    if (config) {
      const { model, agent, provider, effort } = config
      setSetup({ model, agent, provider, effort })
    }
    setId(next)
    setResult(null)
    setReply('')
    setError('')
    if (result || config) window.scrollTo({ top: 0 })
    return true
  }

  function updateReply(text: string) {
    setReply(text)
    setError('')
  }

  async function paste() {
    const field = input.current
    try {
      const text = await navigator.clipboard.readText()
      if (field === input.current && text) updateReply(text)
    } catch {
      toast.error('无法读取剪贴板，请手动粘贴回答')
      field?.focus()
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/check?paper=${id}`)
      toast.success('已复制试卷链接，不含回答和测试配置')
    } catch {
      toast.error('请手动复制地址栏中的试卷链接')
    }
  }

  function check() {
    const report = grade(paper, reply)
    if ('error' in report) {
      setError(report.error)
      input.current?.focus()
      return
    }
    const attempt = {
      model: setup.model.trim(),
      provider: setup.provider.trim(),
      agent: setup.agent.trim(),
      effort: setup.effort,
      time: Date.now(),
      paperId: id,
      score: report.score,
    }
    setResult({ attempt, report, comparison: baseline(attempts, attempt) })
    save([attempt, ...attempts])
    setReply('')
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <div className="relative">
        <PageIntro
          title="模型快测"
          description={result
            ? '单次成绩只反映本组题目的表现。建议保持模型、服务商、工具和思考强度不变，在新对话里复测。'
            : '把整组提示词发到待测模型的新对话，粘贴回答即可评分。无需登录或 API Key。'}
        />
        <div className="absolute top-11 right-0 animate-rise sm:top-16 lg:top-auto lg:bottom-8">
          <CheckHistory
            attempts={attempts}
            temporary={temporary}
            onReplay={(row) => start(row.paperId, row)}
            onClear={() => save([])}
          />
        </div>
      </div>
      {result ? (
        <CheckReport paper={paper} result={result} onRetry={(same) => start(same ? id : newPaperId(paper.mode))} />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="max-sm:w-full max-sm:[&_.tab-strip]:w-full max-sm:[&_button]:flex-1 max-sm:[&_button]:justify-center">
              <Segmented<Mode>
                label="测试模式"
                options={MODE_OPTIONS}
                value={paper.mode}
                onChange={(mode) => { if (mode !== paper.mode) start(newPaperId(mode)) }}
              />
            </div>
            <span className="flex items-center gap-1.5 text-xs text-text-dim max-sm:order-1 max-[360px]:hidden">
              <Clock3 className="size-3.5" />{MODES[paper.mode].time}
            </span>
            <LedgerButton variant="ghost" onClick={copyLink} title="复制试卷链接" aria-label={`复制试卷 ${id} 的链接`} className="bg-bg/90 px-2 font-mono text-xs sm:ml-auto">
              <Link2 /> {id}
            </LedgerButton>
            <LedgerButton onClick={() => start(newPaperId(paper.mode))} className="max-sm:order-2 max-sm:ml-auto"><Shuffle /> 换一组</LedgerButton>
          </div>
          <div className="grid animate-rise gap-4 [animation-delay:80ms] md:grid-cols-2 md:gap-5">
            <PromptPanel key={id} paper={paper} />
            <form className="panel min-w-0 px-5 pb-5 sm:px-6 sm:pb-6" autoComplete="off" onSubmit={(e) => { e.preventDefault(); check() }}>
              <div className="flex items-center justify-between gap-2 py-4">
                <label htmlFor="check-reply" className="flex items-center gap-2.5 text-base font-semibold">
                  <span aria-hidden="true" className="font-mono text-sm text-brand">02</span> 模型回答
                </label>
                <LedgerButton type="button" variant="ghost" className="h-9" onClick={paste}><ClipboardPaste /> 粘贴</LedgerButton>
              </div>
              <textarea
                key={id}
                ref={input}
                id="check-reply"
                className="control scroll-slim block h-28 min-h-28 resize-y py-3 font-mono leading-relaxed md:h-36 md:text-[13px]"
                placeholder={'在这里粘贴模型的完整回答\n支持 JSON 或 Markdown 代码块'}
                value={reply}
                onChange={(e) => updateReply(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? 'check-error' : undefined}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
              {error && <ErrorNote id="check-error" role="alert" className="mt-3">{error}</ErrorNote>}
              <SetupFields
                modelNames={[...new Set([...attempts.map((row) => row.model).filter(Boolean), ...modelNames])]}
                setup={setup}
                onChange={setSetup}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 md:mt-6">
                <p className="flex items-center gap-1.5 text-xs text-text-dim"><LockKeyhole className="size-3.5" /> 回答仅在本机判分</p>
                <LedgerButton type="submit" variant="solid" className="h-10 px-5 max-sm:flex-1" disabled={!reply.trim()}>
                  开始检测 <ArrowRight />
                </LedgerButton>
              </div>
            </form>
          </div>
        </>
      )}
      <p className="mt-5 text-pretty text-[12.5px] leading-relaxed text-text-dim">
        {temporary ? '本地存储不可用，刷新后将丢失本页记录。' : '成绩和配置仅保存在当前浏览器，可在测试记录中清空。'}
        快测不能验证模型身份，也不能凭一次分数判断模型能力是否下降。
      </p>
    </>
  )
}
