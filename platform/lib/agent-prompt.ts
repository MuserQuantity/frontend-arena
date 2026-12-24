import { API_MARKDOWN_URL } from '@/lib/api-docs'
import { API_BASE_URL, type Effort } from '@/lib/constants'
import type { AgentPrompt, BoardModel } from '@/lib/data'
import { formatLimit } from '@/lib/format'

const SITE_URL = new URL(API_BASE_URL).origin
export const AGENT_DOCS_URL = `${SITE_URL}/api`
export const AGENT_DOCS_MD_URL = API_MARKDOWN_URL

export type AgentPromptInput = {
  prompt: AgentPrompt | null
  model: BoardModel | null
  effort: Effort | ''
  apiKey: string
  agent?: string
  provider?: string
  submitToPlatform?: boolean
  returnPreviewUrl?: boolean
}

/** Mask an API key for on-screen preview while still copying the real value. */
export function maskApiKey(raw: string): string {
  const key = raw.trim()
  if (!key) return ''
  if (key.length > 12) return `${key.slice(0, 6)}••••••••${key.slice(-4)}`
  return '•'.repeat(Math.max(8, key.length))
}

/** Format a selected prompt as one line with ID, title, optional summary, category and limit. */
export function formatAgentTask(prompt: AgentPrompt): string {
  const title = prompt.title.trim()
  const summary = prompt.summary.trim()
  const withSummary = summary && summary !== title ? `${title} — ${summary}` : title
  return `${withSummary}（promptId: ${prompt.id}，分类：${prompt.category}，限时：${formatLimit(prompt.timeLimitSec)}）`
}

/** Build the ready-to-paste prompt for coding agents (Claude Code, Codex CLI, Cursor, etc.). */
export function buildAgentPrompt(input: AgentPromptInput, options: { maskKey?: boolean } = {}): string {
  const taskLine = input.prompt ? formatAgentTask(input.prompt) : '<请填写 promptId 与题目标题>'
  const rawKey = input.apiKey.trim()
  const keyLine = rawKey ? (options.maskKey ? maskApiKey(rawKey) : rawKey) : '<你的 API Key>'
  const modelLine = input.model
    ? `${input.model.name}（modelId: ${input.model.id}）`
    : '<请填写模型名称与 modelId>'
  const effortLine = input.effort
    ? input.effort === 'default'
      ? 'default（模型默认）'
      : input.effort
    : '<如 high / xhigh / max / default>'

  const lines = [
    `请参考文档：${AGENT_DOCS_URL}（Markdown：${AGENT_DOCS_MD_URL}），`,
    `执行任务：${taskLine}`,
    ...(input.prompt ? [`仅读取本题：GET ${API_BASE_URL}/prompts?publicId=${input.prompt.id}`] : []),
    `API Key是：${keyLine}`,
    `当前使用的模型是：${modelLine}`,
    `思考强度为：${effortLine}`,
  ]

  const agent = input.agent?.trim()
  if (agent) lines.push(`使用的 Harness 是：${agent}`)
  const provider = input.provider?.trim()
  if (provider) lines.push(`服务商（Provider）是：${provider}`)
  if (input.submitToPlatform && (!input.prompt || input.prompt.listed)) {
    lines.push('提交方式：完成后保存并同时提交平台审核（submitToPlatform=true）')
  } else if (input.returnPreviewUrl) {
    lines.push('提交方式：只保存到个人空间，不申请上架。')
  }
  if (input.returnPreviewUrl) {
    lines.push(
      '预览链接：POST /results 成功（201）后，请在最终回复中原样返回响应里的完整 previewUrl。未公开时提醒我用提交账号登录。不要自行拼接网址或回显 API Key。',
      '微信扫码：仅用该 previewUrl 在本地生成二维码，不要调用在线制码服务。请在最终回复中用等宽代码块原样打印二维码（如 qrencode -t UTF8 的输出），或直接展示生成的二维码 PNG。生成失败时保留链接并说明原因，不要重复提交。',
    )
  }

  lines.push(
    '',
    '请注意，不要参考任何已有项目和已有代码，本地仓库你只允许访问相关 skill 或通过上述 API 进行远端任务的查看与提交，不可查看参考其他模型的任务产出结果。',
  )

  return lines.join('\n')
}
