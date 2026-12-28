'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Brain, ChevronDown, ClipboardPaste, Clock3, Layers, Link2, LockKeyhole, Shuffle, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { CopyButton } from '@/components/copy-button'
import { ErrorNote, Field, LedgerButton, Segmented } from '@/components/form-bits'
import { PageIntro } from '@/components/ledger'
import { SuggestInput } from '@/components/searchable-select'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { EFFORT_LABEL, EFFORTS, HARNESS_SUGGESTIONS, PROVIDER_SUGGESTIONS } from '@/lib/constants'
import { LAZY_MODELS, LAZY_MODELS_EN, MODES, makePaper, newPaperId, type Mode, type Paper } from '@/lib/quick-check/questions'
import { baseline, grade, gradeSingles, type Setup } from '@/lib/quick-check/score'
import { cn } from '@/lib/utils'
import { CheckHistory, useCheckHistory } from './history'
import { CheckReport, type TestResult } from './report'
import { useI18n } from '@/components/i18n/provider'
import { translateQuickCheckMessage } from '@/lib/i18n/messages'

const DRAFT_KEY = 'arena:quick-check:draft'

function PromptPanel({ paper }: { paper: Paper }) {
  const { t } = useI18n()
  const [expanded, setExpanded] = useState(false)
  return (
    <section className="panel flex min-w-0 flex-col" aria-labelledby="check-prompt">
      <div className="flex items-center justify-between gap-2 px-5 py-4 sm:px-6">
        <h2 id="check-prompt" className="flex items-center gap-2.5 text-base font-semibold">
          <span aria-hidden="true" className="font-mono text-sm text-brand">01</span> {t('测试提示词')}
        </h2>
        <CopyButton text={paper.prompt} variant="solid" className="h-9 px-4">{t('复制提示词')}</CopyButton>
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="check-questions"
        onClick={() => setExpanded(!expanded)}
        className="group mx-5 mb-4 flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2.5 text-left text-[13px] text-text-muted sm:mx-6 md:hidden"
      >
        {expanded ? t('收起提示词') : t('查看完整提示词 · {count} 题', { count: paper.questions.length })}
        <ChevronDown className="size-4 transition-transform group-aria-expanded:rotate-180" />
      </button>
      <div
        id="check-questions"
        tabIndex={0}
        role="region"
        aria-label={t('完整提示词')}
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

type ReplyError = { text: string; at: number }

/** One row per question. Each goes into its own conversation, because a model thinks more once it sees several. */
function SingleQuestions({
  paper,
  replies,
  error,
  onChange,
  onPaste,
}: {
  paper: Paper
  replies: string[]
  error: ReplyError | null
  onChange: (text: string, at: number) => void
  onPaste: (at: number) => void
}) {
  const { t, locale } = useI18n()
  const waiting = paper.questions.flatMap((_, i) => (replies[i]?.trim() ? [] : [i]))
  return (
    <>
      <div className="flex items-center justify-between gap-2 py-4">
        <h2 className="text-base font-semibold">{t('逐题提问')}</h2>
        <span className="text-xs text-text-dim" role="status">
          {t('已粘贴')} <span className="font-mono">{paper.questions.length - waiting.length}/{paper.questions.length}</span>
        </span>
      </div>
      <div className="space-y-1 rounded-xl bg-surface px-4 py-3 text-[13.5px] leading-[1.75] text-text-muted">
        <p>{t('每题都新开一个对话，只发这一题，再粘贴模型的完整回复，包括它写出的计算过程。')}</p>
        <p>{t('仅适用于 {models}。其他模型低强度时也可能全部通过，高强度时也可能写出过程。', { models: locale === 'en' ? LAZY_MODELS_EN : LAZY_MODELS })}</p>
      </div>
      <ol>
        {paper.questions.map(({ key, body }, i) => {
          const wrong = error?.at === i
          return (
            <li key={key} className="grid gap-x-8 gap-y-3 border-b border-border py-4 md:grid-cols-2">
              <div className="flex items-start gap-3 text-[13.5px] leading-6">
                <span aria-hidden="true" className="pt-1.5 font-mono text-[12.5px] text-brand">{i + 1}</span>
                <p id={`check-question-${i}`} className="min-w-0 flex-1 pt-1.5 wrap-anywhere">{body}</p>
                <CopyButton text={body} variant={i === waiting[0] ? 'solid' : 'outline'} aria-label={t('复制第 {number} 题', { number: i + 1 })} className="h-10 w-21 md:h-9" />
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <Textarea
                  rows={1}
                  aria-label={t('第 {number} 题的回复', { number: i + 1 })}
                  className="max-h-28 min-h-10 flex-1 resize-none py-[7px] font-mono leading-6 md:min-h-9 md:py-1.5 md:text-[13px] md:leading-[22px]"
                  placeholder={t('粘贴完整回复')}
                  value={replies[i] ?? ''}
                  onChange={(e) => onChange(e.target.value, i)}
                  aria-invalid={wrong}
                  aria-describedby={wrong ? 'check-error' : `check-question-${i}`}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                />
                <LedgerButton type="button" className="h-10 md:h-9" aria-label={t('粘贴第 {number} 题的回复', { number: i + 1 })} onClick={() => onPaste(i)}>
                  <ClipboardPaste /> {t('粘贴')}
                </LedgerButton>
                {wrong && <ErrorNote id="check-error" role="alert" className="w-full">{translateQuickCheckMessage(locale, error.text)}</ErrorNote>}
              </div>
            </li>
          )
        })}
      </ol>
    </>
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
  const { t, tv } = useI18n()
  const [expanded, setExpanded] = useState(false)
  const effortOptions = EFFORTS.map((value) => ({ value, label: tv(EFFORT_LABEL[value]) }))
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
    <fieldset className="@container mt-3 min-w-0 md:mt-5">
      <legend className="mb-3 flex items-center gap-2 text-sm font-medium max-md:sr-only">
        {t('测试配置')} <span className="text-xs font-normal text-text-dim">{t('选填，用于对比历史成绩')}</span>
      </legend>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="check-config"
        onClick={() => setExpanded(!expanded)}
        className="group flex w-full items-center gap-2 py-2 text-sm font-medium md:hidden"
      >
        <span className="shrink-0">{t('测试配置')}</span>
        <span className="truncate text-xs font-normal text-text-dim">{setup.model || t('选填，用于对比历史成绩')}</span>
        <ChevronDown className="ml-auto size-4 shrink-0 text-text-dim transition-transform group-aria-expanded:rotate-180" />
      </button>
      <div id="check-config" className={cn('grid grid-cols-2 gap-3 max-md:mt-2 max-[360px]:grid-cols-1 @2xl:grid-cols-4', !expanded && 'max-md:hidden')}>
        {suggestion('model', t('模型'), t('选择或输入名称'), modelNames)}
        <Field htmlFor="check-effort" label={t('思考强度')} className="gap-1.5">
          <Select
            items={effortOptions}
            value={setup.effort}
            onValueChange={(effort) => onChange({ ...setup, effort: effort ?? 'default' })}
          >
            <SelectTrigger id="check-effort"><SelectValue /></SelectTrigger>
            <SelectContent>
              {effortOptions.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        {suggestion('provider', t('服务商'), t('如官方 API'), PROVIDER_SUGGESTIONS)}
        {suggestion('agent', t('工具 / Harness'), t('如网页版对话'), HARNESS_SUGGESTIONS)}
      </div>
    </fieldset>
  )
}

export function QuickCheck({ initialId, modelNames }: { initialId: string; modelNames: string[] }) {
  const { t, tv, locale } = useI18n()
  const [id, setId] = useState(initialId)
  const paper = useMemo(() => makePaper(id), [id])
  const modeOptions = (['quick', 'deep', 'lazy'] as const).map((value) => ({
    value,
    label: `${tv(MODES[value].label)} · ${t('{count} 题', { count: MODES[value].count })}`,
    icon: { quick: Zap, deep: Layers, lazy: Brain }[value],
  }))
  const lazy = paper.mode === 'lazy'
  // One reply per question in the lazy mode, otherwise a single reply for the whole paper.
  const [replies, setReplies] = useState<string[]>([])
  const [error, setError] = useState<ReplyError | null>(null)
  const [setup, setSetup] = useState<Setup>({ model: '', provider: '', agent: '', effort: 'default' })
  const [result, setResult] = useState<TestResult | null>(null)
  const { attempts, temporary, save } = useCheckHistory()
  const form = useRef<HTMLFormElement>(null)
  const box = (at: number) => form.current?.querySelectorAll('textarea')[at]

  // Keep the same questions across a reload or a trip to another app, without putting answers in the URL.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('paper') === id) return
    url.searchParams.set('paper', id)
    window.history.replaceState(null, '', url)
  }, [id])

  // Phones may drop this tab while the visitor is in another app, so ungraded replies survive a reload too.
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null')
      if (draft?.id === initialId) setReplies(draft.replies)
    } catch {}
  }, [initialId])
  useEffect(() => {
    try {
      if (replies.length) sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ id, replies }))
      else sessionStorage.removeItem(DRAFT_KEY)
    } catch {}
  }, [id, replies])

  function start(next: string, config?: Setup) {
    if (replies.some((text) => text?.trim()) && !window.confirm(t('切换试卷会清空还未检测的回答，确定继续吗？'))) return false
    if (config) {
      const { model, agent, provider, effort } = config
      setSetup({ model, agent, provider, effort })
    }
    setId(next)
    setResult(null)
    setReplies([])
    setError(null)
    if (result || config) window.scrollTo({ top: 0 })
    return true
  }

  function updateReply(text: string, at = 0) {
    setReplies((rows) => {
      const next = [...rows]
      next[at] = text
      return next
    })
    setError(null)
  }

  async function paste(at = 0) {
    const field = box(at)
    try {
      const text = await navigator.clipboard.readText()
      if (field === box(at) && text) updateReply(text, at)
    } catch {
      toast.error(t('无法读取剪贴板，请手动粘贴回答'))
      field?.focus()
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/check?paper=${id}`)
      toast.success(t('已复制试卷链接，不含回答和测试配置'))
    } catch {
      toast.error(t('请手动复制地址栏中的试卷链接'))
    }
  }

  function check() {
    const report = lazy ? gradeSingles(paper, replies) : grade(paper, replies[0] ?? '')
    if ('error' in report) {
      const { error: text, at = 0 } = report
      setError({ text, at })
      box(at)?.focus()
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
    setReplies([])
    window.scrollTo({ top: 0 })
  }

  const ready = lazy ? paper.questions.every((_, i) => replies[i]?.trim()) : replies[0]?.trim()

  return (
    <>
      <div className="relative">
        <PageIntro
          title={t('模型快测')}
          description={result
            ? t('单次成绩只反映本组题目的表现。建议保持模型、服务商、工具和思考强度不变，在新对话里复测。')
            : lazy
              ? t('让模型单独回答几道看似简单的题，看它有没有跳过思考直接作答。无需登录或 API Key。')
              : t('把整组提示词发到待测模型的新对话，粘贴回答即可评分。无需登录或 API Key。')}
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
            <div className="max-sm:w-full max-sm:[&_.tab-strip]:w-full max-sm:[&_button]:flex-1 max-sm:[&_button]:justify-center max-sm:[&_button]:px-1.5 max-sm:[&_svg]:hidden">
              <Segmented<Mode>
                label={t('测试模式')}
                options={modeOptions}
                value={paper.mode}
                onChange={(mode) => { if (mode !== paper.mode) start(newPaperId(mode)) }}
              />
            </div>
            <span className="flex items-center gap-1.5 text-xs text-text-dim max-sm:order-1 max-[360px]:hidden">
              <Clock3 className="size-3.5" />{tv(MODES[paper.mode].time)}
            </span>
            <LedgerButton variant="ghost" onClick={copyLink} title={t('复制试卷链接')} aria-label={t('复制试卷 {id} 的链接', { id })} className="bg-bg/90 px-2 font-mono text-xs sm:ml-auto">
              <Link2 /> {id}
            </LedgerButton>
            <LedgerButton onClick={() => start(newPaperId(paper.mode))} className="max-sm:order-2 max-sm:ml-auto"><Shuffle /> {t('换一组')}</LedgerButton>
          </div>
          <div className={cn('grid animate-rise gap-4 [animation-delay:80ms] md:gap-5', !lazy && 'md:grid-cols-2')}>
            {!lazy && <PromptPanel key={id} paper={paper} />}
            <form ref={form} className="panel min-w-0 px-5 pb-5 sm:px-6 sm:pb-6" autoComplete="off" onSubmit={(e) => { e.preventDefault(); check() }}>
              {lazy ? (
                <SingleQuestions key={id} paper={paper} replies={replies} error={error} onChange={updateReply} onPaste={paste} />
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 py-4">
                    <label htmlFor="check-reply" className="flex items-center gap-2.5 text-base font-semibold">
                      <span aria-hidden="true" className="font-mono text-sm text-brand">02</span> {t('模型回答')}
                    </label>
                    <LedgerButton type="button" variant="ghost" className="h-9" onClick={() => paste()}><ClipboardPaste /> {t('粘贴')}</LedgerButton>
                  </div>
                  <textarea
                    key={id}
                    id="check-reply"
                    className="control scroll-slim block h-28 min-h-28 resize-y py-3 font-mono leading-relaxed md:h-36 md:text-[13px]"
                    placeholder={t('在这里粘贴模型的完整回答\n支持 JSON 或 Markdown 代码块')}
                    value={replies[0] ?? ''}
                    onChange={(e) => updateReply(e.target.value)}
                    aria-invalid={!!error}
                    aria-describedby={error ? 'check-error' : undefined}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                  />
                  {error && <ErrorNote id="check-error" role="alert" className="mt-3">{translateQuickCheckMessage(locale, error.text)}</ErrorNote>}
                </>
              )}
              <SetupFields
                modelNames={[...new Set([...attempts.map((row) => row.model).filter(Boolean), ...modelNames])]}
                setup={setup}
                onChange={setSetup}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 md:mt-6">
                <p className="flex items-center gap-1.5 text-xs text-text-dim"><LockKeyhole className="size-3.5" /> {t('回答仅在本机判分')}</p>
                <LedgerButton type="submit" variant="solid" className="h-10 px-5 max-sm:flex-1" disabled={!ready}>
                  {t('开始检测')} <ArrowRight />
                </LedgerButton>
              </div>
            </form>
          </div>
        </>
      )}
      <p className="mt-5 text-pretty text-[12.5px] leading-relaxed text-text-dim">
        {temporary ? t('本地存储不可用，刷新后将丢失本页记录。') : t('成绩和配置仅保存在当前浏览器，可在测试记录中清空。')}
        {t('快测不能验证模型身份，也不能凭一次分数判断模型能力是否下降。')}
      </p>
    </>
  )
}
