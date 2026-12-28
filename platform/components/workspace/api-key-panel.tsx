'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Copy, Eye, EyeOff, KeyRound, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { changeApiKey, revealApiKey } from '@/app/actions/api-key'
import { AgentPromptBuilder } from '@/components/agent-prompt'
import { CodeSample } from '@/components/code-sample'
import { LedgerButton } from '@/components/form-bits'
import { OrbitLines } from '@/components/orbit-lines'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { KeyInfo } from '@/lib/api-key'
import { API_BASE_URL } from '@/lib/constants'
import type { AgentPrompt, BoardModel } from '@/lib/data'
import { formatDate } from '@/lib/format'
import { useI18n } from '@/components/i18n/provider'

export function ApiKeyPanel({
  info,
  prompts,
  models,
}: {
  info: KeyInfo | null
  prompts: AgentPrompt[]
  models: BoardModel[]
}) {
  const { t, locale } = useI18n()
  const [confirm, setConfirm] = useState<'rotate' | 'revoke' | null>(null)
  const [storedKey, setStoredKey] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [loadingKey, setLoadingKey] = useState(false)
  const [copied, setCopied] = useState(false)
  const [pending, startTransition] = useTransition()
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    },
    [],
  )

  // Prefetch the owner's stored key into memory (masked by default) so Copy / Reveal stay synchronous.
  useEffect(() => {
    if (!info) {
      setStoredKey(null)
      setRevealed(false)
      return
    }
    if (!info.stored) {
      setStoredKey(null)
      setRevealed(false)
      return
    }
    if (storedKey && storedKey.slice(-8) === info.suffix) return
    let cancelled = false
    setLoadingKey(true)
    revealApiKey()
      .then((res) => {
        if (!cancelled && res.ok) setStoredKey(res.key)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingKey(false)
      })
    return () => {
      cancelled = true
    }
  }, [info, storedKey])

  function change(action: 'create' | 'rotate' | 'revoke') {
    startTransition(async () => {
      try {
        const result = await changeApiKey(action, info?.suffix ?? null)
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setStoredKey(result.key)
        setRevealed(false)
        setConfirm(null)
        if (action === 'create') toast.success(t('已生成 API Key（默认隐藏，可随时复制或轮换）'))
        else if (action === 'rotate') toast.success(t('API Key 已轮换，旧密钥已立即失效'))
        else toast.success(t('API Key 已撤销'))
      } catch {
        toast.error(t('操作未确认，请刷新页面检查密钥状态'))
      }
    })
  }

  async function ensureKey(): Promise<string | null> {
    if (storedKey) return storedKey
    setLoadingKey(true)
    try {
      const res = await revealApiKey()
      if (!res.ok) {
        toast.error(res.error)
        return null
      }
      setStoredKey(res.key)
      return res.key
    } catch {
      toast.error(t('读取密钥失败，请刷新页面重试'))
      return null
    } finally {
      setLoadingKey(false)
    }
  }

  async function toggleReveal() {
    if (revealed) {
      setRevealed(false)
      return
    }
    const key = await ensureKey()
    if (key) setRevealed(true)
  }

  async function copyKey() {
    const key = await ensureKey()
    if (!key) return
    try {
      await navigator.clipboard.writeText(key)
      setCopied(true)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1600)
      toast.success(t('已复制 API Key'))
    } catch {
      toast.error(t('无法访问剪贴板，请点眼睛图标显示后手动复制'))
    }
  }

  const canReveal = Boolean(info?.stored || storedKey)
  const keyMeta = info ? { suffix: info.suffix, stored: info.stored } : null

  return (
    <div className="flex flex-col gap-10 pt-6">
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start">
        <div className="panel isolate flex flex-col gap-5 overflow-hidden p-6">
          <OrbitLines className="absolute top-0 right-0 -z-10 w-28 max-sm:w-20" />
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{t('个人 API Key')}</h2>
            <p className="mt-2 max-w-[40ch] text-[13px] leading-relaxed text-text-muted">
              {t('用于读取模型、平台及自己的提示词，并以你的身份提交结果。每个账户一把有效密钥，默认隐藏，随时可复制、轮换或撤销。')}
            </p>
          </div>
          {info ? (
            <>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/80 p-4 backdrop-blur-sm">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="tile">
                    <KeyRound className="size-4" strokeWidth={1.7} />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <code className="text-[13.5px] break-all select-all">
                      {revealed && storedKey ? storedKey : `fa_••••••••${info.suffix}`}
                    </code>
                    <span className="text-[12px] text-text-dim">{t('生成于 {date}', { date: formatDate(info.createdAt, locale) })}</span>
                  </span>
                </div>
                {canReveal && (
                  <div className="flex shrink-0 items-center gap-1">
                    <LedgerButton
                      type="button"
                      variant="ghost"
                      className="size-8 px-0"
                      disabled={loadingKey}
                      aria-label={revealed ? t('隐藏 API Key') : t('显示 API Key')}
                      title={revealed ? t('隐藏') : t('显示')}
                      onClick={toggleReveal}
                    >
                      {loadingKey ? (
                        <LoaderCircle className="animate-spin" />
                      ) : revealed ? (
                        <EyeOff />
                      ) : (
                        <Eye />
                      )}
                    </LedgerButton>
                    <LedgerButton
                      type="button"
                      variant="outline"
                      disabled={loadingKey}
                      onClick={copyKey}
                    >
                      {copied ? <Check className="text-success" /> : <Copy />}
                      {copied ? t('已复制') : t('复制')}
                    </LedgerButton>
                  </div>
                )}
              </div>

              {!canReveal && (
                <p className="rounded-xl bg-warning/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-text">
                  {t('这把旧密钥生成时未保存密文，无法再次查看或自动填入提示词。点击下方「轮换」生成新密钥后，即可默认隐藏并随时一键复制。')}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <LedgerButton disabled={pending} onClick={() => setConfirm('rotate')}>
                  <RefreshCw /> {canReveal ? t('轮换') : t('轮换以支持随时复制')}
                </LedgerButton>
                <LedgerButton disabled={pending} variant="danger" onClick={() => setConfirm('revoke')}>
                  {t('撤销')}
                </LedgerButton>
              </div>
              <p className="text-[12px] leading-relaxed text-text-dim">
                {t('在 API 文档与首页「让 AI 跑」中会自动带入你的密钥（默认打码）。如怀疑泄露，请立即轮换或撤销。')}
              </p>
            </>
          ) : (
            <LedgerButton variant="solid" className="w-fit" disabled={pending} onClick={() => change('create')}>
              {pending ? <LoaderCircle className="animate-spin" /> : <KeyRound />}
              {pending ? t('生成中…') : t('生成 API Key')}
            </LedgerButton>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold">{t('调用示例')}</h3>
            <Link href="/api" className="inline-flex items-center gap-1 text-[13px] text-text-muted hover:text-brand">
              {t('查看完整 API 文档')} <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <p className="text-[13px] leading-relaxed text-text-muted">
            {t('在脚本环境设置 ARENA_API_KEY，不要把密钥放进前端代码、URL 或生成的 HTML。默认保存为个人结果。')}
          </p>
          <CodeSample
            label={t('Bearer 认证')}
            code={`api="${API_BASE_URL}"
auth="Authorization: Bearer $ARENA_API_KEY"
curl -H "$auth" "$api/models"
curl -H "$auth" "$api/prompts"
curl -H "$auth" "$api/results" \\
  -F "promptId=$PROMPT_ID" -F "modelId=$MODEL_ID" \\
  -F "agent=Codex CLI" -F "provider=OpenRouter" -F "effort=high" \\
  -F "minutes=2" -F "seconds=30" -F "file=@result.html"`}
          />
          <p className="text-[12px] leading-relaxed text-text-dim">
            {t('PROMPT_ID 使用提示词的 publicId，MODEL_ID 使用模型的 id。可附加 thumbnail 截图、notes 备注；仅对已上架的提示词传入 submitToPlatform=true 才会提交审核。成功后可用返回的 previewUrl 打开结果，未公开时需登录提交账号。')}
          </p>
        </div>
      </section>

      <section className="border-t border-border pt-8">
        <div className="mb-6 max-w-[66ch]">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">{t('直接让 AI 跑任务')}</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-text-muted">
            {t('选好题目、模型和思考强度，一键复制提示词发给 Claude Code、Codex CLI、Cursor 等 AI 编程工具，即可按 API 文档自动拉题并提交结果。')}
          </p>
        </div>
        <AgentPromptBuilder
          prompts={prompts}
          models={models}
          signedIn
          keyInfo={keyMeta}
          sessionApiKey={storedKey}
          layout="inline"
        />
      </section>

      <Dialog
        open={confirm !== null}
        onOpenChange={(next) => {
          if (!next && !pending) setConfirm(null)
        }}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-lg">
          <DialogHeader icon={TriangleAlert} tone="danger">
            <DialogTitle>{confirm === 'rotate' ? t('轮换 API Key？') : t('撤销 API Key？')}</DialogTitle>
            <DialogDescription>
              {t('当前密钥会立即失效，正在使用它的脚本将无法继续调用接口。')}
              {confirm === 'rotate' && t('新密钥默认隐藏展示，可随时复制并同步用于提示词生成器。')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <LedgerButton disabled={pending} onClick={() => setConfirm(null)}>
              {t('取消')}
            </LedgerButton>
            <LedgerButton variant="danger" disabled={pending} onClick={() => confirm && change(confirm)}>
              {confirm === 'rotate' ? t('确认轮换') : t('确认撤销')}
            </LedgerButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
