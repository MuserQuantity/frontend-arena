'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, Copy, KeyRound, RefreshCw, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { changeApiKey } from '@/app/actions/api-key'
import { AgentPromptBuilder } from '@/components/agent-prompt'
import { CodeSample } from '@/components/code-sample'
import { LedgerButton } from '@/components/form-bits'
import { OrbitLines } from '@/components/orbit-lines'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { API_BASE_URL } from '@/lib/constants'
import type { AgentPrompt, BoardModel } from '@/lib/data'
import { formatDate } from '@/lib/format'

type KeyInfo = { suffix: string; createdAt: Date }

export function ApiKeyPanel({
  info,
  prompts,
  models,
}: {
  info: KeyInfo | null
  prompts: AgentPrompt[]
  models: BoardModel[]
}) {
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState<'rotate' | 'revoke'>('rotate')
  const [secret, setSecret] = useState<string | null>(null)
  const [sessionSecret, setSessionSecret] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function change(action: 'create' | 'rotate' | 'revoke') {
    startTransition(async () => {
      try {
        const result = await changeApiKey(action, info?.suffix ?? null)
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setSecret(result.key)
        setSessionSecret(result.key)
        setOpen(Boolean(result.key))
        if (!result.key) toast.success('API Key 已撤销')
      } catch {
        toast.error('操作未确认，请刷新页面检查密钥状态')
      }
    })
  }

  function ask(action: 'rotate' | 'revoke') {
    setConfirm(action)
    setOpen(true)
  }

  async function copy() {
    if (!secret) return
    try {
      await navigator.clipboard.writeText(secret)
      toast.success('已复制 API Key')
    } catch {
      toast.error('无法访问剪贴板，请手动复制')
    }
  }

  return (
    <div className="flex flex-col gap-10 pt-6">
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start">
      <div className="panel isolate flex flex-col gap-6 overflow-hidden p-6">
        <OrbitLines fade className="absolute -top-10 -right-28 -z-10 w-96 max-sm:-right-52" />
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">个人 API Key</h2>
          <p className="mt-2 max-w-[38ch] text-[13px] leading-relaxed text-text-muted">
            用于读取模型、平台及自己的提示词，并以你的身份提交结果。每个账户只能有一把有效密钥。
          </p>
        </div>
        {info ? (
          <>
            <div className="flex items-center gap-3.5 rounded-xl border border-border bg-surface/80 p-4 backdrop-blur-sm">
              <span className="tile">
                <KeyRound className="size-4" strokeWidth={1.7} />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <code className="truncate text-[13.5px]">fa_••••••••{info.suffix}</code>
                <span className="text-[12px] text-text-dim">生成于 {formatDate(info.createdAt)}</span>
              </span>
            </div>
            <div className="flex gap-2">
              <LedgerButton disabled={pending} onClick={() => ask('rotate')}>
                <RefreshCw /> 轮换
              </LedgerButton>
              <LedgerButton disabled={pending} variant="danger" onClick={() => ask('revoke')}>
                撤销
              </LedgerButton>
            </div>
          </>
        ) : (
          <LedgerButton variant="solid" className="w-fit" disabled={pending} onClick={() => change('create')}>
            <KeyRound /> 生成 API Key
          </LedgerButton>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-semibold">调用示例</h3>
          <Link href="/api" className="inline-flex items-center gap-1 text-[13px] text-text-muted hover:text-brand">
            查看完整 API 文档 <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <p className="text-[13px] leading-relaxed text-text-muted">
          在脚本环境设置 ARENA_API_KEY，不要把密钥放进前端代码、URL 或生成的 HTML。默认保存为个人结果。
        </p>
        <CodeSample
          label="Bearer 认证"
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
          从前两个接口获取提示词和模型 ID。可附加 thumbnail 截图、notes 备注；仅对已上架的提示词传入
          submitToPlatform=true 才会提交审核。
        </p>
      </div>
      </section>

      <section className="border-t border-border pt-8">
        <div className="mb-6 max-w-[66ch]">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">直接让 AI 跑任务</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-text-muted">
            选好题目、模型和思考强度，一键复制提示词发给 Claude Code、Codex CLI、Cursor 等 AI 编程工具，即可按 API
            文档自动拉题并提交结果。
          </p>
        </div>
        <AgentPromptBuilder
          prompts={prompts}
          models={models}
          signedIn
          keySuffix={info?.suffix ?? null}
          sessionApiKey={sessionSecret}
          layout="inline"
        />
      </section>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !pending && !secret) setOpen(false)
        }}
        onOpenChangeComplete={(next) => {
          if (!next) setSecret(null)
        }}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-lg">
          {secret ? (
            <>
              <DialogHeader icon={KeyRound}>
                <DialogTitle>保存你的新 API Key</DialogTitle>
                <DialogDescription>完整密钥只显示这一次。关闭后如有遗失，请轮换密钥。</DialogDescription>
              </DialogHeader>
              <DialogBody>
                <code className="rounded-xl border border-border bg-surface p-4 text-[13px] leading-relaxed break-all select-all">
                  {secret}
                </code>
                <p className="text-[12.5px] leading-relaxed text-text-muted">
                  关闭后密钥会临时填入下方「直接让 AI 跑任务」的提示词模板（仅内存暂存），选好题目和模型即可一键复制。
                </p>
              </DialogBody>
              <DialogFooter>
                <LedgerButton onClick={copy}>
                  <Copy /> 复制
                </LedgerButton>
                <LedgerButton variant="solid" onClick={() => setOpen(false)}>
                  已保存，关闭
                </LedgerButton>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader icon={TriangleAlert} tone="danger">
                <DialogTitle>{confirm === 'rotate' ? '轮换 API Key？' : '撤销 API Key？'}</DialogTitle>
                <DialogDescription>
                  当前密钥会立即失效，正在使用它的脚本将无法继续调用接口。
                  {confirm === 'rotate' && '请用新密钥更新脚本。'}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <LedgerButton disabled={pending} onClick={() => setOpen(false)}>
                  取消
                </LedgerButton>
                <LedgerButton variant="danger" disabled={pending} onClick={() => change(confirm)}>
                  {confirm === 'rotate' ? '确认轮换' : '确认撤销'}
                </LedgerButton>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
