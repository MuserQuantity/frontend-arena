'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, Copy, KeyRound, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { changeApiKey } from '@/app/actions/api-key'
import { LedgerButton } from '@/components/form-bits'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { API_BASE_URL } from '@/lib/constants'
import { formatDate } from '@/lib/format'

type KeyInfo = { suffix: string; createdAt: Date }

export function ApiKeyPanel({ info }: { info: KeyInfo | null }) {
  const [confirm, setConfirm] = useState<'rotate' | 'revoke' | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function change(action: 'create' | 'rotate' | 'revoke') {
    startTransition(async () => {
      try {
        const result = await changeApiKey(action, info?.suffix ?? null)
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setConfirm(null)
        setSecret(result.key)
        if (!result.key) toast.success('API Key 已撤销')
      } catch {
        toast.error('操作未确认，请刷新页面检查密钥状态')
      }
    })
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
    <section className="py-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[16px] font-semibold">个人 API Key</h2>
          <p className="mt-1 text-[13px] text-text-muted">
            用于读取模型、平台及自己的提示词，并以你的身份提交结果。每个账户只能有一把有效密钥。
          </p>
        </div>
        {!info && (
          <LedgerButton variant="solid" disabled={pending} onClick={() => change('create')}>
            <KeyRound /> 生成 API Key
          </LedgerButton>
        )}
      </div>
      {info && (
        <div className="mt-5 flex flex-wrap items-center gap-4 border border-border bg-surface p-4">
          <code className="text-[13px]">fa_••••••••{info.suffix}</code>
          <span className="mr-auto text-[12px] text-text-dim">生成于 {formatDate(info.createdAt)}</span>
          <div className="flex gap-2">
            <LedgerButton disabled={pending} onClick={() => setConfirm('rotate')}>
              <RefreshCw /> 轮换
            </LedgerButton>
            <LedgerButton disabled={pending} variant="danger" onClick={() => setConfirm('revoke')}>
              撤销
            </LedgerButton>
          </div>
        </div>
      )}
      <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="eyebrow">调用示例 · Bearer</h3>
          <Link href="/api" className="inline-flex items-center gap-1 text-[13px] text-text hover:text-brand">
            查看完整 API 文档 <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <p className="text-[13px] text-text-muted">
          在脚本环境设置 ARENA_API_KEY，不要把密钥放进前端代码、URL 或生成的 HTML。默认保存为个人结果。
        </p>
        <pre className="overflow-x-auto border border-border bg-surface p-4 font-mono text-[12px] leading-6">{`api="${API_BASE_URL}"
auth="Authorization: Bearer $ARENA_API_KEY"
curl -H "$auth" "$api/models"
curl -H "$auth" "$api/prompts"
curl -H "$auth" "$api/results" \\
  -F "promptId=$PROMPT_ID" -F "modelId=$MODEL_ID" \\
  -F "agent=Codex CLI" -F "provider=OpenRouter" -F "effort=high" \\
  -F "minutes=2" -F "seconds=30" -F "file=@result.html"`}</pre>
        <p className="text-[12px] leading-relaxed text-text-dim">
          从前两个接口获取提示词和模型 ID。可附加 thumbnail 截图、notes 备注；仅对已上架的提示词传入
          submitToPlatform=true 才会提交审核。
        </p>
      </div>
      {(confirm || secret) && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (open || pending || secret) return
            setConfirm(null)
          }}
        >
          <DialogContent showCloseButton={false} className="border border-border bg-bg p-5 ring-0 sm:max-w-lg">
            {secret ? (
              <>
                <DialogTitle>保存你的新 API Key</DialogTitle>
                <DialogDescription>完整密钥只显示这一次。关闭后如有遗失，请轮换密钥。</DialogDescription>
                <code className="select-all break-all border border-border bg-surface p-3">{secret}</code>
                <div className="flex justify-end gap-2">
                  <LedgerButton onClick={copy}>
                    <Copy /> 复制
                  </LedgerButton>
                  <LedgerButton variant="solid" onClick={() => setSecret(null)}>
                    已保存，关闭
                  </LedgerButton>
                </div>
              </>
            ) : (
              <>
                <DialogTitle>{confirm === 'rotate' ? '轮换 API Key？' : '撤销 API Key？'}</DialogTitle>
                <DialogDescription>
                  当前密钥会立即失效，正在使用它的脚本将无法继续调用接口。
                  {confirm === 'rotate' && '请用新密钥更新脚本。'}
                </DialogDescription>
                <div className="flex justify-end gap-2">
                  <LedgerButton disabled={pending} onClick={() => setConfirm(null)}>
                    取消
                  </LedgerButton>
                  <LedgerButton variant="danger" disabled={pending} onClick={() => confirm && change(confirm)}>
                    {confirm === 'rotate' ? '确认轮换' : '确认撤销'}
                  </LedgerButton>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}
