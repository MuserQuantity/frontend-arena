'use client'

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Check, Copy, Eye, EyeOff, KeyRound, LoaderCircle, RotateCcw, Terminal, X } from 'lucide-react'
import { toast } from 'sonner'
import { changeApiKey, revealApiKey } from '@/app/actions/api-key'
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
import { shortId } from '@/lib/public-id'
import { cn } from '@/lib/utils'
import { CheckboxRow, Field, LedgerButton } from '@/components/form-bits'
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
import { useI18n } from '@/components/i18n/provider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const DRAFT_STORAGE_KEY = 'arena:agent-prompt-draft:v1'

export type AgentKeyInfo = {
  suffix: string
  stored: boolean
} | null

type PromptOption = SearchOption & { prompt: AgentPrompt }
type ModelOption = SearchOption & { model: BoardModel }

type BuilderDraft = {
  promptId: string | null
  modelId: string | null
  effort: Effort | ''
  apiKey: string
  agent: string
  provider: string
  submitToPlatform: boolean
  returnPreviewUrl: boolean
}

const EMPTY_DRAFT: BuilderDraft = {
  promptId: null,
  modelId: null,
  effort: '',
  apiKey: '',
  agent: '',
  provider: '',
  submitToPlatform: false,
  returnPreviewUrl: false,
}

type StoredPrefs = {
  modelId?: string | null
  effort?: Effort | ''
  agent?: string
  provider?: string
  submitToPlatform?: boolean
  returnPreviewUrl?: boolean
}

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
      returnPreviewUrl: parsed.returnPreviewUrl === true,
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
      returnPreviewUrl: draft.returnPreviewUrl,
    }
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Storage may be unavailable in private modes.
  }
}

function usePromptCopy(
  text: string,
  summary: { hasPrompt: boolean; hasModel: boolean; hasEffort: boolean; hasKey: boolean },
) {
  const { t, locale } = useI18n()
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
      if (!summary.hasPrompt) missing.push(t('题目'))
      if (!summary.hasModel) missing.push(t('模型'))
      if (!summary.hasEffort) missing.push(t('思考强度'))

      if (missing.length) {
        toast.success(t('已复制提示词模板（尚未选择{missing}）', { missing: missing.join(locale === 'en' ? ', ' : '、') }))
      } else if (!summary.hasKey) {
        toast.success(t('已复制提示词，发送前记得替换 <你的 API Key>'))
      } else {
        toast.success(t('已复制提示词，可直接粘贴给 AI 工具运行'))
      }
    } catch {
      toast.error(t('无法访问剪贴板，请手动选中内容复制'))
    }
  }, [text, summary.hasPrompt, summary.hasModel, summary.hasEffort, summary.hasKey, t, locale])

  return { copied, copy }
}

/**
 * Loads the signed-in user's own stored API key into memory on demand (never in SSR HTML),
 * stays synced with create/rotate/revoke, and offers one-click key creation when none exists.
 */
function useOwnApiKey({
  signedIn,
  keyInfo,
  externalApiKey,
  active,
  onSyncKey,
  onClearExternalKey,
}: {
  signedIn: boolean
  keyInfo: AgentKeyInfo
  /** Provided by ApiKeyPanel so rotations/revokes immediately mirror into the builder. */
  externalApiKey?: string | null
  active: boolean
  onSyncKey: (key: string, force: boolean) => void
  onClearExternalKey: (revokedKey: string) => void
}) {
  const { t } = useI18n()
  const [localInfo, setLocalInfo] = useState<AgentKeyInfo>(keyInfo)
  const [ownKey, setOwnKey] = useState<string | null>(externalApiKey ?? null)
  const [loadingKey, setLoadingKey] = useState(false)
  const [creatingKey, startCreate] = useTransition()
  const loadedSuffix = useRef<string | null>(externalApiKey ? externalApiKey.slice(-8) : null)
  const prevExternal = useRef<string | null | undefined>(externalApiKey)

  useEffect(() => {
    setLocalInfo(keyInfo)
    if (!keyInfo) {
      setOwnKey(null)
      loadedSuffix.current = null
    }
  }, [keyInfo?.suffix, keyInfo?.stored, keyInfo])

  useEffect(() => {
    if (externalApiKey === undefined || externalApiKey === prevExternal.current) return
    const previous = prevExternal.current
    prevExternal.current = externalApiKey
    if (externalApiKey) {
      setOwnKey(externalApiKey)
      loadedSuffix.current = externalApiKey.slice(-8)
      setLocalInfo({ suffix: externalApiKey.slice(-8), stored: true })
      onSyncKey(externalApiKey, true)
    } else if (previous) {
      setOwnKey(null)
      loadedSuffix.current = null
      onClearExternalKey(previous)
    }
  }, [externalApiKey, onSyncKey, onClearExternalKey])

  useEffect(() => {
    if (!active || !signedIn || !localInfo?.stored) return
    if (loadedSuffix.current === localInfo.suffix && ownKey) return
    let cancelled = false
    setLoadingKey(true)
    revealApiKey()
      .then((res) => {
        if (cancelled) return
        if (res.ok) {
          loadedSuffix.current = res.key.slice(-8)
          setOwnKey(res.key)
          onSyncKey(res.key, false)
        }
      })
      .catch(() => {
        // Silent fallback: user can still paste manually or retry in /me?tab=api.
      })
      .finally(() => {
        if (!cancelled) setLoadingKey(false)
      })
    return () => {
      cancelled = true
    }
  }, [active, signedIn, localInfo?.stored, localInfo?.suffix, ownKey, onSyncKey])

  const createOwnKey = useCallback(() => {
    startCreate(async () => {
      try {
        const res = await changeApiKey('create', null)
        if (!res.ok || !res.key) {
          toast.error(res.ok ? t('未能生成密钥，请刷新后重试') : res.error)
          return
        }
        const suffix = res.key.slice(-8)
        loadedSuffix.current = suffix
        setOwnKey(res.key)
        setLocalInfo({ suffix, stored: true })
        onSyncKey(res.key, true)
        toast.success(t('已生成并自动填入 API Key（默认已隐藏）'))
      } catch {
        toast.error(t('生成失败，请刷新页面重试'))
      }
    })
  }, [onSyncKey, t])

  return { keyInfo: localInfo, ownKey, loadingKey, creatingKey, createOwnKey }
}

type BuilderContentProps = {
  prompts: AgentPrompt[]
  models: BoardModel[]
  draft: BuilderDraft
  onChange: (patch: Partial<BuilderDraft>, options?: { touchedKey?: boolean }) => void
  onReset: () => void
  signedIn?: boolean
  keyInfo: AgentKeyInfo
  ownKey: string | null
  loadingKey: boolean
  creatingKey: boolean
  onCreateOwnKey: () => void
  onFillOwnKey: () => void
  layout: 'inline' | 'dialog'
  copied: boolean
  onCopy: () => void
  previewText: string
  showKey: boolean
  onToggleShowKey: () => void
}

function PromptPreview({
  prompt,
  models,
  selected = false,
}: {
  prompt: AgentPrompt
  models: BoardModel[]
  selected?: boolean
}) {
  const { t, tv } = useI18n()
  const [failedId, setFailedId] = useState<string>()
  const [previewId, setPreviewId] = useState<string>()
  const thumbnail = prompt.thumbnail?.id === failedId ? null : prompt.thumbnail

  // Skip rows the pointer or arrow keys only pass through.
  useEffect(() => {
    if (selected || !thumbnail) return
    const timer = setTimeout(() => setPreviewId(thumbnail.id), 100)
    return () => clearTimeout(timer)
  }, [thumbnail, selected])

  const model = thumbnail && models.find((m) => m.id === thumbnail.modelId)
  const image = thumbnail && (
    <img
      key={thumbnail.id}
      src={selected || previewId === thumbnail.id ? `/thumbnail/${thumbnail.id}` : undefined}
      alt=""
      width={640}
      height={400}
      loading="lazy"
      decoding="async"
      onError={() => setFailedId(thumbnail.id)}
      className="aspect-[16/10] min-h-0 w-full rounded-lg bg-surface-strong object-contain"
    />
  )
  const credit = thumbnail && (
    <span className="flex items-center gap-1.5 text-[11.5px] text-text-dim">
      <span className="shrink-0">{t('最新截图')}</span>
      {model && (
        <>
          <span>·</span>
          <ModelIcon model={model} size={13} />
          <span className="truncate">{model.name}</span>
        </>
      )}
    </span>
  )

  if (!selected) {
    if (!thumbnail) return null
    return (
      <div className="flex max-h-(--available-height) flex-col rounded-xl border border-border bg-panel p-1.5 text-text shadow-pop">
        {image}
        <div className="flex shrink-0 flex-col gap-1 px-1.5 pt-2 pb-1">
          <p className="line-clamp-2 text-[13px] leading-snug font-medium text-balance wrap-anywhere">{prompt.title}</p>
          {credit}
        </div>
      </div>
    )
  }

  const label = t('查看提交结果{model}（新标签页）', { model: model ? ` · ${model.name}` : '' })
  const summary = prompt.summary.trim()
  return (
    <span className="flex items-center gap-2.5">
      {thumbnail && (
        <a
          href={`/r/${thumbnail.id}`}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          title={label}
          className="group/thumb relative w-1/3 max-w-24 shrink-0 rounded-lg ring-1 ring-border transition-shadow hover:ring-brand"
        >
          {image}
          <ArrowUpRight className="absolute right-1 bottom-1 size-4 rounded bg-black/60 p-0.5 text-white transition-opacity pointer-fine:opacity-0 group-hover/thumb:opacity-100 group-focus-visible/thumb:opacity-100" />
        </a>
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <code title={prompt.id} className="rounded bg-surface-strong px-1 py-0.5 font-mono text-[11.5px] text-text">
            {shortId(prompt.id)}
          </code>
          <span>{tv(prompt.category)}</span>
        </span>
        {summary && summary !== prompt.title.trim() && <span className="line-clamp-1 text-text-muted">{t('简介：{summary}', { summary })}</span>}
        {credit && <span className="sm:pointer-fine:hidden">{credit}</span>}
      </span>
    </span>
  )
}

function BuilderContent({
  prompts,
  models,
  draft,
  onChange,
  onReset,
  signedIn,
  keyInfo,
  ownKey,
  loadingKey,
  creatingKey,
  onCreateOwnKey,
  onFillOwnKey,
  layout,
  copied,
  onCopy,
  previewText,
  showKey,
  onToggleShowKey,
}: BuilderContentProps) {
  const { t, tv, locale } = useI18n()
  const ids = useId()
  const [copiedKey, setCopiedKey] = useState(false)
  const keyCopyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (keyCopyTimer.current) clearTimeout(keyCopyTimer.current)
    },
    [],
  )

  const copyRawKey = useCallback(async () => {
    const raw = draft.apiKey.trim()
    if (!raw) return
    try {
      await navigator.clipboard.writeText(raw)
      setCopiedKey(true)
      if (keyCopyTimer.current) clearTimeout(keyCopyTimer.current)
      keyCopyTimer.current = setTimeout(() => setCopiedKey(false), 1600)
      toast.success(t('已复制 API Key'))
    } catch {
      toast.error(t('无法访问剪贴板，请手动复制'))
    }
  }, [draft.apiKey])

  const promptGroups = useMemo<SearchGroup<PromptOption>[]>(() => {
    const toOption = (p: AgentPrompt): PromptOption => {
      const meta = getCategoryMeta(p.category)
      return {
        value: p.id,
        label: p.title,
        keywords: `${shortId(p.id)} ${p.id} ${p.summary} ${p.category} ${tv(p.category)} ${meta ? `${meta.group} ${meta.keywords} ${tv(meta.group)}` : ''}`,
        prompt: p,
      }
    }
    return [
      { value: t('平台提示词'), items: prompts.filter((p) => p.listed).map(toOption) },
      { value: t('我的提示词（未上架）'), items: prompts.filter((p) => !p.listed).map(toOption) },
    ]
  }, [prompts, t, tv])

  const modelGroups = useMemo<SearchGroup<ModelOption>[]>(
    () => [
      {
        value: t('模型'),
        items: models.map((m) => ({
          value: m.id,
          label: m.name,
          keywords: `${m.vendor} ${m.id}`,
          model: m,
        })),
      },
    ],
    [models, t],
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
      draft.submitToPlatform ||
      draft.returnPreviewUrl,
  )
  const usingOwnKey = Boolean(ownKey && draft.apiKey === ownKey)
  const linkClass = 'text-text underline decoration-border-strong underline-offset-4 hover:decoration-brand'

  const effortOptions = EFFORTS.map((value) => ({
    value,
    label:
      value === 'default'
        ? t('默认（default）')
        : `${EFFORT_LABEL[value]}${locale === 'en' ? ` (${value})` : `（${value}）`}`,
  }))

  const controls = (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={t('题目（提示词）')}
          htmlFor={`${ids}-prompt`}
          hint={
            selectedPrompt ? (
              <PromptPreview prompt={selectedPrompt} models={models} selected />
            ) : (
              t('搜索编号、标题、简介或分类，选中后自动带入编号与简介')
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
            placeholder={t('搜索或选择提示词')}
            emptyText={t('没有匹配的提示词')}
            required={false}
            clearable
            renderPreview={(o) => <PromptPreview prompt={o.prompt} models={models} />}
            renderItem={(o) => {
              const summary = o.prompt.summary.trim()
              const distinctSummary = summary && summary !== o.prompt.title.trim()
              return (
                <span className="flex flex-col gap-0.5">
                  <span className="flex items-baseline gap-2">
                    <span className="tnum shrink-0 font-mono text-[11.5px] text-text-dim">{shortId(o.prompt.id)}</span>
                    <span className="truncate font-medium text-text">{o.label}</span>
                  </span>
                  {distinctSummary && <span className="truncate text-[11.5px] text-text-muted">{summary}</span>}
                  <span className="text-[11px] text-text-dim">
                    {tv(o.prompt.category)}
                  </span>
                </span>
              )
            }}
          />
        </Field>

        <Field
          label={t('模型')}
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
              t('选择要评测的模型，自动附带准确的 modelId')
            )
          }
        >
          <SearchableSelect
            id={`${ids}-model`}
            groups={modelGroups}
            value={modelOption}
            onValueChange={(next) => onChange({ modelId: next?.model.id ?? null })}
            placeholder={t('搜索模型名称或厂商')}
            emptyText={t('没有匹配的模型')}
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
        <Field label={t('思考强度')} htmlFor={`${ids}-effort`}>
          <Select
            items={effortOptions}
            value={draft.effort || null}
            onValueChange={(next) => onChange({ effort: (next as Effort | null) ?? '' })}
          >
            <SelectTrigger id={`${ids}-effort`}>
              <SelectValue placeholder={t('选择思考强度')} />
            </SelectTrigger>
            <SelectContent>
              {effortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label={t('Harness（选填）')} htmlFor={`${ids}-harness`}>
          <SuggestInput
            id={`${ids}-harness`}
            suggestions={HARNESS_SUGGESTIONS}
            placeholder={t('如 Claude Code')}
            maxLength={80}
            value={draft.agent}
            onValueChange={(agent) => onChange({ agent })}
            required={false}
          />
        </Field>

        <Field label={t('Provider（选填）')} htmlFor={`${ids}-provider`}>
          <SuggestInput
            id={`${ids}-provider`}
            suggestions={PROVIDER_SUGGESTIONS}
            placeholder={t('如 官方订阅')}
            maxLength={80}
            value={draft.provider}
            onValueChange={(provider) => onChange({ provider })}
            required={false}
          />
        </Field>
      </div>

      <Field
        label={t('API Key（选填）')}
        htmlFor={`${ids}-apikey`}
        hint={
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            {usingOwnKey ? (
              <span>
                <span className="text-success">{t('已自动带入你的 API Key')}</span>{locale === 'en' ? ' (' : '（'}
                <code className="rounded bg-surface-strong px-1 py-0.5 font-mono text-[11.5px] text-text">
                  fa_••••••••{keyInfo?.suffix ?? ownKey?.slice(-8)}
                </code>
                {t('，默认隐藏，复制时写入完整密钥）。可随时前往')}{' '}
                <Link href="/me?tab=api" className={linkClass}>
                  {t('个人空间轮换或撤销')}
                </Link>
                {locale === 'en' ? '.' : '。'}
              </span>
            ) : ownKey ? (
              <>
                <span>{t('已改为手动输入或留空占位。')}</span>
                <button
                  type="button"
                  onClick={onFillOwnKey}
                  className="font-medium text-brand underline underline-offset-4 hover:text-brand-hover"
                >
                  {t('重新填入我的密钥')}
                </button>
              </>
            ) : loadingKey ? (
              <span className="inline-flex items-center gap-1.5">
                <LoaderCircle className="size-3 animate-spin" />
                {t('正在读取你的 API Key…')}
              </span>
            ) : keyInfo && !keyInfo.stored ? (
              <span>
                {t('旧密钥')}{' '}
                <code className="rounded bg-surface-strong px-1 py-0.5 font-mono text-[11.5px] text-text">
                  fa_••••••••{keyInfo.suffix}
                </code>{' '}
                {t('生成时未保存密文，可手动粘贴，或前往')}{' '}
                <Link href="/me?tab=api" className={linkClass}>
                  {t('个人空间轮换一次')}
                </Link>{' '}
                {t('后即可随时复制并自动带入。')}
              </span>
            ) : signedIn ? (
              <>
                <span>{t('还没有 API Key？')}</span>
                <button
                  type="button"
                  disabled={creatingKey}
                  onClick={onCreateOwnKey}
                  className="inline-flex items-center gap-1 font-medium text-brand underline underline-offset-4 hover:text-brand-hover disabled:opacity-50"
                >
                  {creatingKey && <LoaderCircle className="size-3 animate-spin" />}
                  {creatingKey ? t('生成中…') : t('一键生成并填入')}
                </button>
                <span>
                  {t('，或前往')}{' '}
                  <Link href="/me?tab=api" className={linkClass}>
                    {t('个人空间管理')}
                  </Link>
                  {t('（留空则保留占位符）。')}
                </span>
              </>
            ) : (
              <span>
                <Link href="/sign-in?next=/api%23quick-run" className={linkClass}>
                  {t('登录后')}
                </Link>
                {t('可自动带入自己的 API Key 并随时复制；也可以留空或手动粘贴（仅本地内存拼接）。')}
              </span>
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
            onChange={(e) => onChange({ apiKey: e.target.value }, { touchedKey: true })}
            placeholder={
              keyInfo
                ? t('粘贴 fa_••••••••{suffix}（可留空）', { suffix: keyInfo.suffix })
                : t('粘贴你的 fa_... 密钥（可留空）')
            }
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className={cn('font-mono pl-9.5 text-[13px]', draft.apiKey ? 'pr-24' : 'pr-10')}
          />
          {draft.apiKey && (
            <>
              <button
                type="button"
                aria-label={t('复制 API Key')}
                title={t('复制密钥')}
                onClick={copyRawKey}
                className="absolute right-16 grid size-7 place-items-center rounded-md text-text-dim transition-colors hover:text-text"
              >
                {copiedKey ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
              </button>
              <button
                type="button"
                aria-label={t('清空 API Key')}
                title={t('清空，改用占位符')}
                onClick={() => onChange({ apiKey: '' }, { touchedKey: true })}
                className="absolute right-8.5 grid size-7 place-items-center rounded-md text-text-dim transition-colors hover:text-text"
              >
                <X className="size-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={showKey ? t('隐藏 API Key') : t('显示 API Key')}
            title={showKey ? t('隐藏') : t('显示')}
            onClick={onToggleShowKey}
            className="absolute right-1 grid size-8 place-items-center rounded-md text-text-dim transition-colors hover:text-text"
          >
            {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <CheckboxRow
          name="returnPreviewUrl"
          label={t('完成后返回预览链接和二维码')}
          description={t('可点击链接或用微信扫码打开作品。未公开时，仅提交者和管理员登录后可查看。')}
          checked={draft.returnPreviewUrl}
          onChange={(e) => onChange({ returnPreviewUrl: e.target.checked })}
        />
        <CheckboxRow
          name="submitToPlatform"
          label={t('同时提交平台审核')}
          description={
            canSubmitToPlatform
              ? t('审核通过后公开展示。不勾选则只保存到个人空间。')
              : t('个人提示词尚未上架，只能保存到个人空间，仍可返回链接和二维码。')
          }
          checked={canSubmitToPlatform && draft.submitToPlatform}
          disabled={!canSubmitToPlatform}
          onChange={(e) => onChange({ submitToPlatform: e.target.checked })}
        />
      </div>
    </div>
  )

  const preview = (
    <div className="panel flex min-w-0 flex-col overflow-hidden">
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface/70 py-2 pr-2.5 pl-4">
        <div className="flex min-w-0 items-center gap-2">
          <Terminal className="size-3.5 shrink-0 text-brand" strokeWidth={2} />
          <span className="truncate font-mono text-[12px] font-medium text-text">{t('Agent 执行提示词')}</span>
          {selectedPrompt && (
            <span
              className={cn(
                'hidden rounded-md bg-surface-strong px-1.5 py-0.5 font-mono text-[11px] text-text-muted',
                layout === 'dialog' ? 'sm:inline' : 'xl:inline',
              )}
            >
              {shortId(selectedPrompt.id)}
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
            <LedgerButton type="button" variant="ghost" className="px-2" onClick={onReset} title={t('清空选项')}>
              <RotateCcw />
              <span className="max-sm:sr-only">{t('重置')}</span>
            </LedgerButton>
          )}
          {layout === 'inline' ? (
            <LedgerButton type="button" variant="solid" onClick={onCopy}>
              {copied ? <Check /> : <Copy />}
              {copied ? t('已复制') : t('复制提示词')}
            </LedgerButton>
          ) : (
            <LedgerButton type="button" variant="ghost" className="px-2" onClick={onCopy}>
              {copied ? <Check className="text-success" /> : <Copy />}
              {copied ? t('已复制') : t('复制')}
            </LedgerButton>
          )}
        </div>
      </div>

      <pre
        aria-label={t('生成的 Agent 执行提示词')}
        tabIndex={0}
        className={cn(
          'scroll-slim overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-[12px] leading-[1.85] text-text outline-offset-[-2px] sm:text-[12.5px]',
          layout === 'dialog' && 'max-h-56 overflow-y-auto bg-surface/35',
        )}
      >
        {previewText}
      </pre>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface/40 px-4 py-2.5 text-[12px] leading-relaxed text-text-dim">
        <span>{t('直接粘贴到 Claude Code、Codex CLI、Cursor 等 AI 编程工具即可自动拉题执行。')}</span>
        {draft.apiKey.trim() && !showKey && <span className="text-brand">{t('复制时将填入完整 API Key')}</span>}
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
  keyInfo = null,
  sessionApiKey,
  layout = 'inline',
}: {
  prompts: AgentPrompt[]
  models: BoardModel[]
  initialPromptId?: string | null
  initialModelId?: string | null
  signedIn?: boolean
  keyInfo?: AgentKeyInfo
  /** Passed by ApiKeyPanel to sync newly created/rotated/revoked keys immediately. */
  sessionApiKey?: string | null
  layout?: 'inline' | 'dialog'
}) {
  const validInitialPrompt =
    initialPromptId != null && prompts.some((p) => p.id === initialPromptId) ? initialPromptId : null
  const validInitialModel = initialModelId && models.some((m) => m.id === initialModelId) ? initialModelId : null

  const [draft, setDraft] = useState<BuilderDraft>(() => ({
    ...EMPTY_DRAFT,
    promptId: validInitialPrompt,
    modelId: validInitialModel,
    apiKey: sessionApiKey ?? '',
  }))
  const [showKey, setShowKey] = useState(false)
  const hydratedPrefs = useRef(false)
  const keyTouched = useRef(false)
  const { locale } = useI18n()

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
      returnPreviewUrl: prev.returnPreviewUrl || Boolean(stored.returnPreviewUrl),
    }))
  }, [models])

  const handleSyncKey = useCallback((key: string, force: boolean) => {
    if (!force && keyTouched.current) return
    if (force) keyTouched.current = false
    setDraft((prev) => ({ ...prev, apiKey: key }))
    setShowKey(false)
  }, [])

  const handleClearExternalKey = useCallback((revokedKey: string) => {
    setDraft((prev) => (prev.apiKey === revokedKey ? { ...prev, apiKey: '' } : prev))
  }, [])

  const own = useOwnApiKey({
    signedIn,
    keyInfo,
    externalApiKey: sessionApiKey,
    active: true,
    onSyncKey: handleSyncKey,
    onClearExternalKey: handleClearExternalKey,
  })

  const handleChange = useCallback((patch: Partial<BuilderDraft>, options?: { touchedKey?: boolean }) => {
    if (options?.touchedKey) keyTouched.current = true
    setDraft((prev) => {
      const next = { ...prev, ...patch }
      writeStoredPrefs(next)
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    keyTouched.current = true
    setDraft(EMPTY_DRAFT)
    writeStoredPrefs(EMPTY_DRAFT)
  }, [])

  const handleFillOwnKey = useCallback(() => {
    if (!own.ownKey) return
    keyTouched.current = false
    setDraft((prev) => ({ ...prev, apiKey: own.ownKey! }))
    setShowKey(false)
  }, [own.ownKey])

  const selectedPrompt = useMemo(
    () => (draft.promptId != null ? (prompts.find((p) => p.id === draft.promptId) ?? null) : null),
    [prompts, draft.promptId],
  )
  const selectedModel = useMemo(
    () => (draft.modelId ? (models.find((m) => m.id === draft.modelId) ?? null) : null),
    [models, draft.modelId],
  )

  const promptInput = useMemo(
    () => ({ ...draft, prompt: selectedPrompt, model: selectedModel }),
    [draft, selectedPrompt, selectedModel],
  )

  const copyText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: false, locale }), [promptInput, locale])
  const previewText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: !showKey, locale }), [promptInput, showKey, locale])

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
      keyInfo={own.keyInfo}
      ownKey={own.ownKey}
      loadingKey={own.loadingKey}
      creatingKey={own.creatingKey}
      onCreateOwnKey={own.createOwnKey}
      onFillOwnKey={handleFillOwnKey}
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
  openWith: (promptId?: string | null) => void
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
  keyInfo = null,
  children,
}: {
  prompts: AgentPrompt[]
  models: BoardModel[]
  signedIn?: boolean
  keyInfo?: AgentKeyInfo
  children: React.ReactNode
}) {
  const { t, locale } = useI18n()
  const [open, setOpen] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const hydratedPrefs = useRef(false)
  const keyTouched = useRef(false)
  const [draft, setDraft] = useState<BuilderDraft>(EMPTY_DRAFT)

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
      returnPreviewUrl: prev.returnPreviewUrl || Boolean(stored.returnPreviewUrl),
    }))
  }, [models])

  const handleSyncKey = useCallback((key: string, force: boolean) => {
    if (!force && keyTouched.current) return
    if (force) keyTouched.current = false
    setDraft((prev) => ({ ...prev, apiKey: key }))
    setShowKey(false)
  }, [])

  const handleClearExternalKey = useCallback((revokedKey: string) => {
    setDraft((prev) => (prev.apiKey === revokedKey ? { ...prev, apiKey: '' } : prev))
  }, [])

  const own = useOwnApiKey({
    signedIn,
    keyInfo,
    active: open,
    onSyncKey: handleSyncKey,
    onClearExternalKey: handleClearExternalKey,
  })

  const handleChange = useCallback((patch: Partial<BuilderDraft>, options?: { touchedKey?: boolean }) => {
    if (options?.touchedKey) keyTouched.current = true
    setDraft((prev) => {
      const next = { ...prev, ...patch }
      writeStoredPrefs(next)
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    keyTouched.current = true
    setDraft(EMPTY_DRAFT)
    writeStoredPrefs(EMPTY_DRAFT)
  }, [])

  const handleFillOwnKey = useCallback(() => {
    if (!own.ownKey) return
    keyTouched.current = false
    setDraft((prev) => ({ ...prev, apiKey: own.ownKey! }))
    setShowKey(false)
  }, [own.ownKey])

  const openWith = useCallback(
    (promptId?: string | null) => {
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
    () => ({ ...draft, prompt: selectedPrompt, model: selectedModel }),
    [draft, selectedPrompt, selectedModel],
  )

  const copyText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: false, locale }), [promptInput, locale])
  const previewText = useMemo(() => buildAgentPrompt(promptInput, { maskKey: !showKey, locale }), [promptInput, showKey, locale])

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
            <DialogTitle>{t('让 AI 直接跑任务')}</DialogTitle>
            <DialogDescription>
              {t('选好题目、模型和思考强度，复制提示词发给 Claude Code、Codex CLI、Cursor 等工具，即可按 API 文档自动拉题并提交结果。')}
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
              keyInfo={own.keyInfo}
              ownKey={own.ownKey}
              loadingKey={own.loadingKey}
              creatingKey={own.creatingKey}
              onCreateOwnKey={own.createOwnKey}
              onFillOwnKey={handleFillOwnKey}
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
              {t('查看 API 文档')}
            </Link>
            <LedgerButton type="button" onClick={() => setOpen(false)}>
              {t('关闭')}
            </LedgerButton>
            <LedgerButton type="button" variant="solid" onClick={copy}>
              {copied ? <Check /> : <Copy />}
              {copied ? t('已复制') : t('复制提示词')}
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
  label,
  className,
}: {
  promptId?: string
  variant?: 'solid' | 'outline' | 'ghost'
  label?: string
  className?: string
}) {
  const { t } = useI18n()
  const ctx = useContext(AgentPromptContext)
  if (!ctx) return null
  return (
    <LedgerButton type="button" variant={variant} className={className} onClick={() => ctx.openWith(promptId)}>
      <Terminal />
      {label ?? t('让 AI 跑')}
    </LedgerButton>
  )
}
