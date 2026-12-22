'use client'

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, Eye, EyeOff, KeyRound, RotateCcw, Terminal, X } from 'lucide-react'
import { toast } from 'sonner'
import { buildAgentPrompt } from '@/lib/agent-prompt'
import {
  EFFORTS,
  EFFORT_LABEL,
  getCategoryMeta,
  HARNESS_SUGGESTIONS,
  PROVIDER_SUGGESTIONS,
  type Effort,
} from '@/lib/constants'
import type { AgentPrompt, BoardModel } from '@/lib/data'
import { formatLimit } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Field, LedgerButton } from '@/components/form-bits'
import { ModelIcon } from '@/components/ledger'
import { SearchableSelect, SuggestInput, type SearchGroup, type SearchOption } from '@/components/searchable-select'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const DRAFT_STORAGE_KEY = 'arena:agent-prompt-draft:v1'

type PromptOption = SearchOption & { prompt: AgentPrompt }
type ModelOption = SearchOption & { model: BoardModel }

type BuilderDraft = {
  promptId: number | null
  modelId: string | null
  effort: Effort | ''
  apiKey: string
  agent: string
  provider: string
  submitToPlatform: boolean
}

type StoredPrefs = {
  modelId?: string | null
  effort?: Effort | ''
  agent?: string
  provider?: string
  submitToPlatform?: boolean
}

const EFFORT_OPTIONS = EFFORTS.map((value) => ({
  value,
  label: value === 'default' ? '默认（default）' : `${EFFORT_LABEL[value]}（${value}）`,
}))

function readStoredPrefs(models: BoardModel[]): StoredPrefs | null {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredPrefs
    const modelOk = parsed.modelId && models.some((m) => m.id === parsed.modelId) ? parsed.modelId : null
    const effortOk =
      parsed.effort && (EFFORTS as readonly string[]).includes(parsed.effort) ? (parsed.effort as Effort) : ''
    return {
      modelId: modelOk,
      effort: effortOk,
      agent: typeof parsed.agent === 'string' ? parsed.agent : '',
      provider: typeof parsed.provider === 'string' ? parsed.provider : '',
      submitToPlatform: Boolean(parsed.submitToPlatform),
    }
  } catch {
    return null
  }
}

function writeStoredPrefs(draft: BuilderDraft) {
  try {
    const prefs: StoredPrefs = {
      modelId: draft.modelId,
      effort: draft.effort,
      agent: draft.agent,
      provider: draft.provider,
      submitToPlatform: draft.submitToPlatform,
    }
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Storage may be unavailable in private modes.
  }
}

function usePromptCopy(text: string, summary: { hasPrompt: boolean; hasModel: boolean; hasEffort: boolean; hasKey: boolean }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1800)

      const missing: string[] = []
      if (!summary.hasPrompt) missing.push('题目')
      if (!summary.hasModel) missing.push('模型')
      if (!summary.hasEffort) missing.push('思考强度')

      if (missing.length) {
        toast.success(`已复制提示词模板（尚未选择${missing.join('、')}）`)
      } else if (!summary.hasKey) {
        toast.success('已复制提示词，发送前记得替换 <你的 API Key>')
      } else {
        toast.success('已复制提示词，可直接粘贴给 AI 工具运行')
      }
    } catch {
      toast.error('无法访问剪贴板，请手动选中内容复制')
    }
  }, [text, summary.hasPrompt, summary.hasModel, summary.hasEffort, summary.hasKey])

  return { copied, copy }
}

type BuilderContentProps = {
  prompts: AgentPrompt[]
  models: BoardModel[]
  draft: BuilderDraft
  onChange: (patch: Partial<BuilderDraft>) => void
  onReset: () => void
  signedIn?: boolean
  keySuffix?: string | null
  sessionApiKey?: string | null
  layout: 'inline' | 'dialog'
  copied: boolean
  onCopy: () => void
  previewText: string
  showKey: boolean
  onToggleShowKey: () => void
}

function BuilderContent({
  prompts,
  models,
  draft,
  onChange,
  onReset,
  signedIn,
  keySuffix,
  sessionApiKey,
  layout,
  copied,
  onCopy,
  previewText,
  showKey,
  onToggleShowKey,
}: BuilderContentProps) {
  const ids = useId()

  const promptGroups = useMemo<SearchGroup<PromptOption>[]>(() => {
    const toOption = (p: AgentPrompt): PromptOption => {
      const meta = getCategoryMeta(p.category)
      return {
        value: String(p.id),
        label: p.title,
        keywords: `#${p.id} ${p.id} ${p.summary} ${p.category} ${meta ? `${meta.group} ${meta.keywords}` : ''}`,
        prompt: p,
      }
    }
    return [
      { value: '平台提示词', items: prompts.filter((p) => p.listed).map(toOption) },
      { value: '我的提示词（未上架）', items: prompts.filter((p) => !p.listed).map(toOption) },
    ]
  }, [prompts])

  const modelGroups = useMemo<SearchGroup<ModelOption>[]>(
    () => [
      {
        value: '模型',
        items: models.map((m) => ({
          value: m.id,
          label: m.name,
          keywords: `${m.vendor} ${m.id}`,
          model: m,
        })),
      },
    ],
    [models],
  )

  const promptOption = useMemo(() => {
    if (draft.promptId == null) return null
    for (const g of promptGroups) {
      const hit = g.items.find((o) => o.prompt.id === draft.promptId)
      if (hit) return hit
    }
    return null
  }, [promptGroups, draft.promptId])

  const modelOption = useMemo(() => {
    if (!draft.modelId) return null
    return modelGroups[0]?.items.find((o) => o.model.id === draft.modelId) ?? null
  }, [modelGroups, draft.modelId])

  const selectedPrompt = promptOption?.prompt ?? null
  const selectedModel = modelOption?.model ?? null
  const canSubmitToPlatform = !selectedPrompt || selectedPrompt.listed
  const hasAnySelection = Boolean(
    selectedPrompt ||
      selectedModel ||
      draft.effort ||
      draft.apiKey.trim() ||
      draft.agent.trim() ||
      draft.provider.trim() ||
      draft.submitToPlatform,
  )
  const cleanSummary = selectedPrompt?.summary.trim() ?? ''
  const showSummary = Boolean(cleanSummary && selectedPrompt && cleanSummary !== selectedPrompt.title.trim())

  const controls = (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="题目（提示词）"
          htmlFor={`${ids}-prompt`}
          hint={
            selectedPrompt ? (
              <span className="flex flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <code className="rounded bg-surface-strong px-1 py-0.5 font-mono text-[11.5px] text-text">
                    promptId: {selectedPrompt.id}
                  </code>
                  <span>·</span>
                  <span className="whitespace-nowrap">{selectedPrompt.category}</span>
                  <span>·</span>
                  <span className="whitespace-nowrap">限时 {formatLimit(selectedPrompt.timeLimitSec)}</span>
                </span>
                {showSummary && <span className="line-clamp-1 text-text-muted">简介：{cleanSummary}</span>}
              </span>
            ) : (
              '搜索编号、标题、简介或分类，选中后自动带入编号与简介'
            )
          }
        >
          <SearchableSelect
            id={`${ids}-prompt`}
            groups={promptGroups}
            value={promptOption}
            onValueChange={(next) =>
              onChange({
                promptId: next?.prompt.id ?? null,
                ...(next && !next.prompt.listed ? { submitToPlatform: false } : {}),
              })
            }
            placeholder="搜索或选择提示词"
            emptyText="没有匹配的提示词"
            required={false}
            clearable
            renderItem={(o) => {
              const summary = o.prompt.summary.trim()
              const distinctSummary = summary && summary !== o.prompt.title.trim()
              return (
                <span className="flex flex-col gap-0.5">
                  <span className="flex items-baseline gap-2">
                    <span className="tnum shrink-0 font-mono text-[11.5px] text-text-dim">#{o.prompt.id}</span>
                    <span className="truncate font-medium text-text">{o.label}</span>
                  </span>
                  {distinctSummary && <span className="truncate text-[11.5px] text-text-muted">{summary}</span>}
                  <span className="text-[11px] text-text-dim">
                    {o.prompt.category} · 限时 {formatLimit(o.prompt.timeLimitSec)}
                  </span>
                </span>
              )
            }}
          />
        </Field>

        <Field
          label="模型"
          htmlFor={`${ids}-model`}
          hint={
            selectedModel ? (
              <span>
                <code className="rounded bg-surface-strong px-1 py-0.5 font-mono text-[11.5px] text-text">
                  modelId: {selectedModel.id}
                </code>
                {selectedModel.vendor ? ` · ${selectedModel.vendor}` : ''}
              </span>
            ) : (
              '选择要评测的模型，自动附带准确的 modelId'
            )
          }
        >
          <SearchableSelect
            id={`${ids}-model`}
            groups={modelGroups}
            value={modelOption}
            onValueChange={(next) => onChange({ modelId: next?.model.id ?? null })}
            placeholder="搜索模型名称或厂商"
            emptyText="没有匹配的模型"
            required={false}
            clearable
            icon={modelOption && <ModelIcon model={modelOption.model} size={16} className="text-text" />}
            renderItem={(o) => (
              <span className="flex items-center gap-2.5">
                <ModelIcon model={o.model} size={16} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-baseline gap-2">
                    <span className="truncate">{o.label}</span>
                    {o.model.vendor && <span className="truncate text-[11.5px] text-text-dim">{o.model.vendor}</span>}
                  </span>
                  <span className="truncate font-mono text-[11px] text-text-dim">{o.model.id}</span>
                </span>
              </span>
            )}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="思考强度" htmlFor={`${ids}-effort`}>
          <Select
            items={EFFORT_OPTIONS}
            value={draft.effort || null}
            onValueChange={(next) => onChange({ effort: (next as Effort | null) ?? '' })}
          >
            <SelectTrigger id={`${ids}-effort`}>
              <SelectValue placeholder="选择思考强度" />
            </SelectTrigger>
            <SelectContent>
              {EFFORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Harness（选填）" htmlFor={`${ids}-harness`}>
          <SuggestInput
            id={`${ids}-harness`}
            suggestions={HARNESS_SUGGESTIONS}
            placeholder="如 Claude Code"
            maxLength={80}
            value={draft.agent}
            onValueChange={(agent) => onChange({ agent })}
            required={false}
          />
        </Field>

        <Field label="Provider（选填）" htmlFor={`${ids}-provider`}>
          <SuggestInput
            id={`${ids}-provider`}
            suggestions={PROVIDER_SUGGESTIONS}
            placeholder="如 官方订阅"
            maxLength={80}
            value={draft.provider}
            onValueChange={(provider) => onChange({ provider })}
            required={false}
          />
        </Field>
      </div>

      <Field
        label="API Key（选填）"
        htmlFor={`${ids}-apikey`}
        hint={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {sessionApiKey && draft.apiKey === sessionApiKey ? (
              <span className="text-success">已自动填入刚生成的密钥（仅内存暂存，不会持久化）。</span>
            ) : keySuffix ? (
              <span>
                当前密钥为{' '}
                <code className="rounded bg-surface-strong px-1 py-0.5 font-mono text-[11.5px] text-text">
                  fa_••••••••{keySuffix}
                </code>
                ，留空则保留占位符；仅在本地内存拼接，不会上传或保存。
              </span>
            ) : signedIn ? (
              <span>
                还没有密钥？前往{' '}
                <Link
                  href="/me?tab=api"
                  className="text-text underline decoration-border-strong underline-offset-4 hover:decoration-brand"
                >
                  个人空间生成 API Key
                </Link>
                （留空则保留占位符）。
              </span>
            ) : (
              <span>
                登录后可在{' '}
                <Link
                  href="/me?tab=api"
                  className="text-text underline decoration-border-strong underline-offset-4 hover:decoration-brand"
                >
                  个人空间
                </Link>{' '}
                生成 API Key（留空则保留占位符，仅在本地内存拼接）。
              </span>
            )}
            {sessionApiKey && draft.apiKey !== sessionApiKey && (
              <button
                type="button"
                onClick={() => onChange({ apiKey: sessionApiKey })}
                className="font-medium text-brand underline underline-offset-4 hover:text-brand-hover"
              >
                填入刚生成的密钥
              </button>
            )}
          </span>
        }
      >
        <div className="relative flex items-center">
          <span className="pointer-events-none absolute left-3 grid size-4 place-items-center text-text-dim">
            <KeyRound className="size-4" strokeWidth={1.8} />
          </span>
          <Input
            id={`${ids}-apikey`}
            type={showKey ? 'text' : 'password'}
            value={draft.apiKey}
            onChange={(e) => onChange({ apiKey: e.target.value })}
            placeholder={keySuffix ? `粘贴 fa_••••••••${keySuffix}（可留空）` : '粘贴你的 fa_... 密钥（可留空）'}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={cn('font-mono pl-9.5 text-[13px]', draft.apiKey ? 'pr-16' : 'pr-10')}
          />
          {draft.apiKey && (
            <button
              type="button"
              aria-label="清空 API Key"
              title="清空"
              onClick={() => onChange({ apiKey: '' })}
              className="absolute right-8 grid size-7 place-items-center rounded-md text-text-dim transition-colors hover:text-text"
            >
              <X className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
            title={showKey ? '隐藏' : '显示'}
            onClick={onToggleShowKey}
            className="absolute right-1 grid size-8 place-items-center rounded-md text-text-dim transition-colors hover:text-text"
          >
            {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      <label
        className={cn(
          'flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface/70 px-4 py-3 transition-colors duration-200 hover:border-border-strong has-checked:border-brand/40 has-checked:bg-brand/6',
          !canSubmitToPlatform && 'cursor-not-allowed opacity-50',
        )}
      >
        <input
          type="checkbox"
          checked={canSubmitToPlatform && draft.submitToPlatform}
          disabled={!canSubmitToPlatform}
          onChange={(e) => onChange({ submitToPlatform: e.target.checked })}
          className="checkbox mt-px"
        />
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] font-medium text-text">在提示词中要求同时提交平台审核</span>
          <span className="text-[12px] leading-relaxed text-text-dim">
            {canSubmitToPlatform
              ? '勾选后附加 submitToPlatform=true 指示；不勾选则默认只保存到你的个人空间。'
              : '未上架的个人提示词只能保存到个人空间，暂不可申请上架结果。'}
          </span>
        </span>
      </label>
    </div>
  )

  const preview = (
    <div className="panel flex min-w-0 flex-col overflow-hidden">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface/70 py-2 pr-2.5 pl-4">
        <div className="flex min-w-0 items-center gap-2">
          <Terminal className="size-3.5 shrink-0 text-brand" strokeWidth={2} />
          <span className="truncate font-mono text-[12px] font-medium text-text">Agent 执行提示词</span>
          {selectedPrompt && (
            <span
              className={cn(
                'hidden rounded-md bg-surface-strong px-1.5 py-0.5 font-mono text-[11px] text-text-muted',
                layout === 'dialog' ? 'sm:inline' : 'xl:inline',
              )}
            >
              #{selectedPrompt.id}
            </span>
          )}
          {selectedModel && (
            <span
              className={cn(
                'hidden max-w-28 truncate rounded-md bg-surface-strong px-1.5 py-0.5 font-mono text-[11px] text-text-muted',
                layout === 'dialog' ? 'sm:inline' : 'xl:inline',
              )}
            >
              {selectedModel.id}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {hasAnySelection && (
            <LedgerButton type="button" variant="ghost" className="px-2" onClick={onReset} title="清空选项">
              <RotateCcw />
              <span className="max-sm:sr-only">重置</span>
            </LedgerButton>
          )}
          {layout === 'inline' ? (
            <LedgerButton type="button" variant="solid" onClick={onCopy}>
              {copied ? <Check /> : <Copy />}
              {copied ? '已复制' : '复制提示词'}
            </LedgerButton>
          ) : (
            <LedgerButton type="button" variant="ghost" className="px-2" onClick={onCopy}>
              {copied ? <Check className="text-success" /> : <Copy />}
              {copied ? '已复制' : '复制'}
            </LedgerButton>
          )}
        </div>
      </div>

      <pre
        aria-label="生成的 Agent 执行提示词"
        tabIndex={0}
        className={cn(
          'scroll-slim overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-[12px] leading-[1.85] text-text outline-offset-[-2px] sm:text-[12.5px]',
          layout === 'dialog' && 'max-h-56 overflow-y-auto bg-surface/35',
        )}
      >
        {previewText}
      </pre>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface/40 px-4 py-2.5 text-[12px] leading-relaxed text-text-dim">
        <span>直接粘贴到 Claude Code、Codex CLI、Cursor 等 AI 编程工具即可自动拉题执行。</span>
        {draft.apiKey.trim() && !showKey && <span className="text-brand">复制时将填入完整 API Key</span>}
      </div>
    </div>
  )

  if (layout === 'dialog') {
    return (
      <div className="flex flex-col gap-5">
        {controls}
        {preview}
      </div>
    )
  }

  return (
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-10">
      {controls}
      {preview}
    </div>
  )
}

export function AgentPromptBuilder({
  prompts,
  models,
  initialPromptId = null,
  initialModelId = null,
  signedIn = false,
  keySuffix = null,
  sessionApiKey = null,
  layout = 'inline',
}: {
  prompts: AgentPrompt[]
  models: BoardModel[]
  initialPromptId?: number | null
  initialModelId?: string | null
  signedIn?: boolean
  keySuffix?: string | null
  sessionApiKey?: string | null
  layout?: 'inline' | 'dialog'
}) {
  const validInitialPrompt =
    initialPromptId != null && prompts.some((p) => p.id === initialPromptId) ? initialPromptId : null
  const validInitialModel = initialModelId && models.some((m) => m.id === initialModelId) ? initialModelId : null

  const [draft, setDraft] = useState<BuilderDraft>(() => ({
    promptId: validInitialPrompt,
    modelId: validInitialModel,
    effort: '',
    apiKey: sessionApiKey ?? '',
    agent: '',
    provider: '',
    submitToPlatform: false,
  }))
  const [showKey, setShowKey] = useState(false)
  const prevSessionKey = useRef<string | null>(sessionApiKey)
  const hydratedPrefs = useRef(false)

  useEffect(() => {
    if (hydratedPrefs.current) return
    hydratedPrefs.current = true
    const stored = readStoredPrefs(models)
    if (!stored) return
    setDraft((prev) => ({
      ...prev,
      modelId: prev.modelId ?? stored.modelId ?? null,
      effort: prev.effort || stored.effort || '',
      agent: prev.agent || stored.agent || '',
      provider: prev.provider || stored.provider || '',
      submitToPlatform: prev.submitToPlatform || Boolean(stored.submitToPlatform),
    }))
  }, [models])

  useEffect(() => {
    if (sessionApiKey === prevSessionKey.current) return
    const previous = prevSessionKey.current
    prevSessionKey.current = sessionApiKey
    if (sessionApiKey) {
      setDraft((prev) => ({ ...prev, apiKey: sessionApiKey }))
      setShowKey(false)
    } else if (previous) {
      setDraft((prev) => (prev.apiKey === previous ? { ...prev, apiKey: '' } : prev))
    }
  }, [sessionApiKey])

  const handleChange = useCallback((patch: Partial<BuilderDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch }
      writeStoredPrefs(next)
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    const empty: BuilderDraft = {
      promptId: null,
      modelId: null,
      effort: '',
      apiKey: '',
      agent: '',
      provider: '',
      submitToPlatform: false,
    }
    setDraft(empty)
    writeStoredPrefs(empty)
  }, [])

  const selectedPrompt = useMemo(
    () => (draft.promptId != null ? (prompts.find((p) => p.id === draft.promptId) ?? null) : null),
    [prompts, draft.promptId],
  )
  const selectedModel = useMemo(
    () => (draft.modelId ? (models.find((m) => m.id === draft.modelId) ?? null) : null),
    [models, draft.modelId],
  )

  const promptInput = useMemo(
    () => ({
      prompt: selectedPrompt,
      model: selectedModel,
      effort: draft.effort,
      apiKey: draft.apiKey,
      agent: draft.agent,
      provider: draft.provider,
      submitToPlatform: draft.submitToPlatform,
    }),
    [selectedPrompt, selectedModel, draft.effort, draft.apiKey, draft.agent, draft.provider, draft.submitToPlatform],
  )

  const copyText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: false }), [promptInput])
  const previewText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: !showKey }), [promptInput, showKey])

  const { copied, copy } = usePromptCopy(copyText, {
    hasPrompt: Boolean(selectedPrompt),
    hasModel: Boolean(selectedModel),
    hasEffort: Boolean(draft.effort),
    hasKey: Boolean(draft.apiKey.trim()),
  })

  return (
    <BuilderContent
      prompts={prompts}
      models={models}
      draft={draft}
      onChange={handleChange}
      onReset={handleReset}
      signedIn={signedIn}
      keySuffix={keySuffix}
      sessionApiKey={sessionApiKey}
      layout={layout}
      copied={copied}
      onCopy={copy}
      previewText={previewText}
      showKey={showKey}
      onToggleShowKey={() => setShowKey((v) => !v)}
    />
  )
}

type AgentPromptContextValue = {
  openWith: (promptId?: number | null) => void
}

const AgentPromptContext = createContext<AgentPromptContextValue | null>(null)

/**
 * Shares one Agent Prompt dialog across a page (e.g. Overview or Workspace) so
 * every task row can open it pre-selected without duplicating lists or losing
 * the user's chosen model / effort / in-memory API key between tasks.
 */
export function AgentPromptProvider({
  prompts,
  models,
  signedIn = false,
  keySuffix = null,
  children,
}: {
  prompts: AgentPrompt[]
  models: BoardModel[]
  signedIn?: boolean
  keySuffix?: string | null
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const hydratedPrefs = useRef(false)
  const [draft, setDraft] = useState<BuilderDraft>({
    promptId: null,
    modelId: null,
    effort: '',
    apiKey: '',
    agent: '',
    provider: '',
    submitToPlatform: false,
  })

  useEffect(() => {
    if (hydratedPrefs.current) return
    hydratedPrefs.current = true
    const stored = readStoredPrefs(models)
    if (!stored) return
    setDraft((prev) => ({
      ...prev,
      modelId: prev.modelId ?? stored.modelId ?? null,
      effort: prev.effort || stored.effort || '',
      agent: prev.agent || stored.agent || '',
      provider: prev.provider || stored.provider || '',
      submitToPlatform: prev.submitToPlatform || Boolean(stored.submitToPlatform),
    }))
  }, [models])

  const handleChange = useCallback((patch: Partial<BuilderDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch }
      writeStoredPrefs(next)
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    const empty: BuilderDraft = {
      promptId: null,
      modelId: null,
      effort: '',
      apiKey: '',
      agent: '',
      provider: '',
      submitToPlatform: false,
    }
    setDraft(empty)
    writeStoredPrefs(empty)
  }, [])

  const openWith = useCallback(
    (promptId?: number | null) => {
      if (promptId !== undefined) {
        const match = promptId != null ? prompts.find((p) => p.id === promptId) : undefined
        setDraft((prev) => ({
          ...prev,
          promptId: match ? match.id : null,
          ...(match && !match.listed ? { submitToPlatform: false } : {}),
        }))
      }
      setOpen(true)
    },
    [prompts],
  )

  const selectedPrompt = useMemo(
    () => (draft.promptId != null ? (prompts.find((p) => p.id === draft.promptId) ?? null) : null),
    [prompts, draft.promptId],
  )
  const selectedModel = useMemo(
    () => (draft.modelId ? (models.find((m) => m.id === draft.modelId) ?? null) : null),
    [models, draft.modelId],
  )

  const promptInput = useMemo(
    () => ({
      prompt: selectedPrompt,
      model: selectedModel,
      effort: draft.effort,
      apiKey: draft.apiKey,
      agent: draft.agent,
      provider: draft.provider,
      submitToPlatform: draft.submitToPlatform,
    }),
    [selectedPrompt, selectedModel, draft.effort, draft.apiKey, draft.agent, draft.provider, draft.submitToPlatform],
  )

  const copyText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: false }), [promptInput])
  const previewText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: !showKey }), [promptInput, showKey])

  const { copied, copy } = usePromptCopy(copyText, {
    hasPrompt: Boolean(selectedPrompt),
    hasModel: Boolean(selectedModel),
    hasEffort: Boolean(draft.effort),
    hasKey: Boolean(draft.apiKey.trim()),
  })

  const docsHref = selectedPrompt ? `/api?prompt=${selectedPrompt.id}#quick-run` : '/api#quick-run'
  const ctx = useMemo(() => ({ openWith }), [openWith])

  return (
    <AgentPromptContext.Provider value={ctx}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader icon={Terminal}>
            <DialogTitle>让 AI 直接跑任务</DialogTitle>
            <DialogDescription>
              选好题目、模型和思考强度，复制提示词发给 Claude Code、Codex CLI、Cursor 等工具，即可按 API 文档自动拉题并提交结果。
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <BuilderContent
              prompts={prompts}
              models={models}
              draft={draft}
              onChange={handleChange}
              onReset={handleReset}
              signedIn={signedIn}
              keySuffix={keySuffix}
              layout="dialog"
              copied={copied}
              onCopy={copy}
              previewText={previewText}
              showKey={showKey}
              onToggleShowKey={() => setShowKey((v) => !v)}
            />
          </DialogBody>
          <DialogFooter>
            <Link href={docsHref} onClick={() => setOpen(false)} className="btn btn-ghost mr-auto max-sm:hidden">
              查看 API 文档
            </Link>
            <LedgerButton type="button" onClick={() => setOpen(false)}>
              关闭
            </LedgerButton>
            <LedgerButton type="button" variant="solid" onClick={copy}>
              {copied ? <Check /> : <Copy />}
              {copied ? '已复制' : '复制提示词'}
            </LedgerButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AgentPromptContext.Provider>
  )
}

/** Opens the nearest AgentPromptProvider dialog, optionally pre-selecting a prompt. */
export function AgentPromptTrigger({
  promptId,
  variant = 'outline',
  label = '让 AI 跑',
  className,
}: {
  promptId?: number
  variant?: 'solid' | 'outline' | 'ghost'
  label?: string
  className?: string
}) {
  const ctx = useContext(AgentPromptContext)
  if (!ctx) return null
  return (
    <LedgerButton type="button" variant={variant} className={className} onClick={() => ctx.openWith(promptId)}>
      <Terminal />
      {label}
    </LedgerButton>
  )
}
