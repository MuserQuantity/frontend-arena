import type { HarnessCheck } from '@/lib/db/schema'
import { MAX_HTML_BYTES } from '@/lib/constants'
import { formatDuration, formatLimit } from '@/lib/format'

const EXTERNAL_RESOURCE_RE =
  /(?:<(?:script|link|img|iframe|source|video|audio)\b[^>]*\b(?:src|href)\s*=\s*["']?\s*(?:https?:)?\/\/)|(?:@import\s+(?:url\()?\s*["']?(?:https?:)?\/\/)|(?:\bfrom\s+["']https?:\/\/)|(?:\bimport\(\s*["']https?:\/\/)|(?:\bfetch\(\s*["']https?:\/\/)/i

const DOCUMENT_RE = /<(?:html|body|head|main|div|canvas|svg|script|section)\b/i

export function resultChecks(input: {
  html: string
  durationSec: number
  timeLimitSec: number
  promptListed: boolean
  modelActive: boolean
}): HarnessCheck[] {
  const bytes = new TextEncoder().encode(input.html).length
  const external = input.html.match(EXTERNAL_RESOURCE_RE)
  return [
    {
      id: 'prompt-listed',
      label: '对应提示词已在平台上架',
      pass: input.promptListed,
      severity: 'hard',
      detail: input.promptListed ? '提示词状态正常' : '提示词未上架或已下架，无法提交平台结果',
    },
    {
      id: 'model-active',
      label: '模型由平台提供且处于启用状态',
      pass: input.modelActive,
      severity: 'hard',
      detail: input.modelActive ? '模型可用' : '模型不存在或已停用',
    },
    {
      id: 'time-limit',
      label: '执行时间未超出提示词时限',
      pass: input.durationSec > 0 && input.durationSec <= input.timeLimitSec,
      severity: 'hard',
      detail: `用时 ${formatDuration(input.durationSec)} / 时限 ${formatLimit(input.timeLimitSec)}`,
    },
    {
      id: 'size',
      label: 'HTML 体积不超过 2 MB',
      pass: bytes > 0 && bytes <= MAX_HTML_BYTES,
      severity: 'hard',
      detail: `${(bytes / 1024).toFixed(1)} KB`,
    },
    {
      id: 'document',
      label: '内容为可渲染的 HTML 文档',
      pass: DOCUMENT_RE.test(input.html),
      severity: 'hard',
      detail: DOCUMENT_RE.test(input.html) ? '检测到 HTML 结构' : '未检测到任何 HTML 结构标签',
    },
    {
      id: 'self-contained',
      label: '不依赖外部网络资源',
      pass: !external,
      severity: 'soft',
      detail: external
        ? `检测到外部资源引用：${external[0].slice(0, 80)}（沙箱内将被拦截）`
        : '所有资源均为内联',
    },
  ]
}

export function promptChecks(input: {
  title: string
  body: string
  timeLimitSec: number
  maxTimeLimitSec: number
  duplicateTitle: boolean
}): HarnessCheck[] {
  return [
    {
      id: 'body-length',
      label: '提示词正文足够具体',
      pass: input.body.trim().length >= 40,
      severity: 'hard',
      detail: `正文 ${input.body.trim().length} 字符（至少 40）`,
    },
    {
      id: 'time-limit',
      label: '执行时限在平台允许范围内',
      pass: input.timeLimitSec >= 60 && input.timeLimitSec <= input.maxTimeLimitSec,
      severity: 'hard',
      detail: `${formatLimit(input.timeLimitSec)}（上限 ${formatLimit(input.maxTimeLimitSec)}）`,
    },
    {
      id: 'unique-title',
      label: '与平台现有提示词不重名',
      pass: !input.duplicateTitle,
      severity: 'soft',
      detail: input.duplicateTitle ? '平台已有同名提示词' : '无重名',
    },
  ]
}

export function modelRequestChecks(input: {
  existingModel: string | null
  pendingDuplicate: boolean
}): HarnessCheck[] {
  return [
    {
      id: 'not-provided',
      label: '与平台现有模型不重复',
      pass: !input.existingModel,
      severity: 'hard',
      detail: input.existingModel ? `平台已提供「${input.existingModel}」` : '未找到同名模型',
    },
    {
      id: 'no-pending-duplicate',
      label: '没有其他待处理的同名申请',
      pass: !input.pendingDuplicate,
      severity: 'soft',
      detail: input.pendingDuplicate ? '已有其他用户申请了同名模型' : '无重复申请',
    },
  ]
}

export function normalizeModelName(name: string) {
  return name.toLowerCase().replace(/[\s._-]+/g, '')
}
