export const SITE_NAME = 'Frontend Arena'
export const API_BASE_URL = 'https://frontend-arena.org/api/v1'

export const CATEGORIES = ['前端页面', '微缩场景', '交互工具', '数据可视化', '小游戏'] as const

export const TIME_LIMIT_OPTIONS = [300, 600, 900, 1200, 1800, 2700, 3600] as const

export const MAX_HTML_BYTES = 2 * 1024 * 1024
export const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024
export const MAX_RESULT_REQUEST_BYTES = 5 * 1024 * 1024

export const MODEL_ICONS = [
  'claude',
  'gpt',
  'gemini',
  'glm',
  'grok',
  'kimi',
  'deepseek',
  'hunyuan',
  'meta',
  'minimax',
  'qwen',
  'stepfun',
  'xiaomimimo',
] as const

/** Icons drawn in brand colors; the others are single-color and follow the text color. */
export const COLOR_ICONS: readonly string[] = ['claude', 'gemini']

/** Reasoning effort a submitter reports for a result; 'default' means the model's default. */
export const EFFORTS = ['default', 'none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const
export type Effort = (typeof EFFORTS)[number]

export const EFFORT_LABEL: Record<Effort, string> = {
  default: '默认',
  none: 'None',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'XHigh',
  max: 'Max',
}

/** Badge text for an effort; empty for unknown or the model default. */
export function effortBadge(effort: string): string {
  return effort && effort !== 'default' ? (EFFORT_LABEL[effort as Effort] ?? effort) : ''
}

export const HARNESS_SUGGESTIONS = [
  'Claude Code',
  'Codex CLI',
  'Amp',
  'Cursor',
  'Gemini CLI',
  'OpenCode',
  'Kimi CLI',
  '网页版对话',
  'API 直接调用',
]

export const PROVIDER_SUGGESTIONS = [
  '官方 API',
  '官方订阅',
  'OpenRouter',
  'AWS Bedrock',
  'Google Vertex AI',
  'Azure OpenAI',
]

export type PlatformStatus = 'none' | 'pending' | 'approved' | 'rejected'

export type ReviewStatus =
  | 'queued'
  | 'ai_reviewing'
  | 'needs_human'
  | 'approved'
  | 'rejected'
  | 'withdrawn'

export type ReviewKind = 'prompt' | 'result' | 'model'

export const PLATFORM_STATUS_LABEL: Record<PlatformStatus, string> = {
  none: '个人',
  pending: '审核中',
  approved: '已上架',
  rejected: '未通过',
}

export const MODEL_REQUEST_STATUS_LABEL: Record<string, string> = {
  pending: '审核中',
  approved: '已上线',
  rejected: '未通过',
  withdrawn: '已撤回',
}

export const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  queued: '排队中',
  ai_reviewing: 'AI 审核中',
  needs_human: '待人工',
  approved: '已通过',
  rejected: '已拒绝',
  withdrawn: '已撤回',
}

export const VERDICT_LABEL: Record<string, string> = {
  approve: '建议通过',
  reject: '建议拒绝',
  uncertain: '拿不准',
}

export const REVIEW_KIND_LABEL: Record<ReviewKind, string> = {
  prompt: '提示词上架',
  result: '结果上架',
  model: '新增模型',
}
