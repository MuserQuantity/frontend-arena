export const SITE_NAME = 'Frontend Arena'
export const API_BASE_URL = 'https://frontend-arena.org/api/v1'

export const CATEGORIES = [
  // 页面与界面
  '官网与落地页',
  'Web 应用界面',
  '系统界面复刻',
  '排版与演示',
  // 工具、数据与科普
  '交互工具',
  '数据可视化',
  '算法与科普',
  // 3D、模拟与视觉
  '微缩场景',
  '3D 场景',
  '物理与仿真',
  '视觉与动效',
  // 游戏、音画与综合
  '网页游戏',
  '音频与音乐',
  '综合与其他',
] as const

export type Category = (typeof CATEGORIES)[number]

export const DEFAULT_CATEGORY: Category = '官网与落地页'

export type CategoryGroup = '页面与界面' | '工具、数据与科普' | '3D、模拟与视觉' | '游戏、音画与综合'

export type CategoryMeta = {
  group: CategoryGroup
  description: string
  /** Extra search terms matched when filtering prompts by keyword. */
  keywords: string
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  官网与落地页: {
    group: '页面与界面',
    description: '品牌官网、产品发布与对比页、个人作品集、电商商店与营销落地页',
    keywords: '前端页面 品牌 官网 落地页 产品展示 对比页 作品集 电商 营销 landing page portfolio ecommerce',
  },
  'Web 应用界面': {
    group: '页面与界面',
    description: 'SaaS 工作台、管理后台、聊天/邮件/媒体客户端、复杂表单与组件库',
    keywords: '应用 后台 管理 控制台 工作台 客户端 表单 组件 设计系统 SaaS dashboard UI component',
  },
  系统界面复刻: {
    group: '页面与界面',
    description: 'Windows/Mac/iOS 桌面与经典软件复刻、复古终端、拟物硬件与仪表盘',
    keywords: '复刻 系统 OS 桌面 Windows 98 macOS iOS 画图 终端 复古 拟物 硬件 replica retro skeuomorphic',
  },
  排版与演示: {
    group: '页面与界面',
    description: '交互式幻灯片/PPT、滚动叙事长文、杂志报纸排版、简历与动态海报',
    keywords: '排版 演示 幻灯片 PPT 滚动叙事 杂志 报纸 简历 海报 阅读器 scrollytelling editorial slides typography',
  },
  交互工具: {
    group: '工具、数据与科普',
    description: '看板待办、代码/Markdown 编辑器、白板绘图、流程图与各类效率工具',
    keywords: '工具 效率 看板 待办 编辑器 白板 像素画 流程图 思维导图 计算器 配色 正则 JSON 番茄钟 tool editor utility',
  },
  数据可视化: {
    group: '工具、数据与科普',
    description: '多维图表与 BI 看板、金融 K 线、交互地图、关系拓扑图谱与时间轴',
    keywords: '数据 可视化 图表 K线 行情 地图 地理 关系图 知识图谱 拓扑 时间轴 信息图 仪表盘 chart dataviz map graph',
  },
  算法与科普: {
    group: '工具、数据与科普',
    description: '算法与数据结构可视化、数学几何交互演示、计算机原理与互动科普',
    keywords: '算法 数据结构 排序 寻路 数学 几何 傅里叶 科普 教学 原理 神经网络 演示 algorithm math explainer education',
  },
  微缩场景: {
    group: '3D、模拟与视觉',
    description: '桌面微缩景观、等距视角房间与街角、体素/低多边形沙盘与摆件模型',
    keywords: '微缩 沙盘 等距 房间 街角 建筑 体素 景观 diorama isometric voxel miniature',
  },
  '3D 场景': {
    group: '3D、模拟与视觉',
    description: 'Three.js / WebGL 三维世界、沉浸漫游、建筑地形与 3D 产品展示配置',
    keywords: '3D Three.js WebGL 三维 漫游 空间 建筑 地形 产品展示 模型 宇宙 渲染 scene',
  },
  物理与仿真: {
    group: '3D、模拟与视觉',
    description: '流体与熔岩灯、刚体/软体/布料碰撞、天体引力、落沙元胞、电路与生态仿真',
    keywords: '物理 仿真 模拟 流体 熔岩灯 刚体 布料 碰撞 弹球 引力 轨道 落沙 生命游戏 光学 电路 热力学 physics simulation',
  },
  视觉与动效: {
    group: '3D、模拟与视觉',
    description: '生成艺术、GLSL Shader 与光线步进、分形流场、纯 CSS/SVG 插画与粒子动效',
    keywords: '视觉 动效 艺术 生成艺术 Shader GLSL 分形 流场 SVG CSS 矢量 插画 粒子 微交互 视错觉 generative art animation',
  },
  网页游戏: {
    group: '游戏、音画与综合',
    description: '街机动作、益智棋牌、平台跳跃、塔防与肉鸽、节奏音游、3D 游戏与文字冒险',
    keywords: '游戏 小游戏 街机 益智 棋牌 俄罗斯方块 贪吃蛇 2048 象棋 围棋 平台 肉鸽 塔防 射击 文字冒险 game',
  },
  音频与音乐: {
    group: '游戏、音画与综合',
    description: 'Web Audio 合成器、鼓机与步进音序器、虚拟乐器、白噪音混音与音频可视化',
    keywords: '音频 音乐 合成器 鼓机 音序器 钢琴 吉他 乐器 节拍器 调音器 白噪音 声景 Web Audio synth music',
  },
  综合与其他: {
    group: '游戏、音画与综合',
    description: '跨类别综合评测、无障碍与国际化、渲染性能压力测试及浏览器创意实验',
    keywords: '综合 其他 压力测试 性能 无障碍 国际化 实验 跨类别 a11y benchmark stress test other',
  },
}

const CATEGORY_GROUP_ORDER: readonly CategoryGroup[] = [
  '页面与界面',
  '工具、数据与科普',
  '3D、模拟与视觉',
  '游戏、音画与综合',
]

export const CATEGORY_GROUPS: readonly { label: CategoryGroup; items: readonly Category[] }[] = CATEGORY_GROUP_ORDER.map(
  (group) => ({
    label: group,
    items: CATEGORIES.filter((c) => CATEGORY_META[c].group === group),
  }),
)

/** Maps renamed legacy category names so old URLs and forms keep working seamlessly. */
export const LEGACY_CATEGORY_MAP: Readonly<Record<string, Category>> = {
  前端页面: '官网与落地页',
  小游戏: '网页游戏',
}

export function resolveCategory(raw?: string | null): Category | undefined {
  if (!raw) return undefined
  if ((CATEGORIES as readonly string[]).includes(raw)) return raw as Category
  return LEGACY_CATEGORY_MAP[raw]
}

export function getCategoryMeta(raw?: string | null): CategoryMeta | undefined {
  const category = resolveCategory(raw)
  return category ? CATEGORY_META[category] : undefined
}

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

export type PlatformStatus = 'none' | 'pending' | 'approved' | 'rejected' | 'unlisted'

export const EDITABLE_PROMPT_STATUSES: readonly string[] = ['none', 'rejected', 'unlisted'] satisfies PlatformStatus[]

export type ReviewStatus =
  | 'queued'
  | 'ai_reviewing'
  | 'needs_human'
  | 'approved'
  | 'rejected'
  | 'withdrawn'

export type ReviewKind = 'prompt' | 'result' | 'model'

/** Reviews still waiting for a decision. */
export const OPEN_REVIEW_STATUSES: readonly string[] = ['queued', 'ai_reviewing', 'needs_human'] satisfies ReviewStatus[]

/** Per-user review limits; admins are exempt. */
export const MAX_OPEN_REVIEWS = 10
export const MAX_DAILY_REVIEWS = 30

/** Prompt rows per request, both on first paint and when scrolling. */
export const BOARD_BATCH_SIZE = 3

export const PLATFORM_STATUS_LABEL: Record<PlatformStatus, string> = {
  none: '个人',
  pending: '审核中',
  approved: '已上架',
  rejected: '未通过',
  unlisted: '已下架',
}

/** An approved result keeps its approval, but isn't listed while its prompt is hidden. */
export function resultDisplayStatus(status: PlatformStatus, promptStatus: string): PlatformStatus {
  return status === 'approved' && promptStatus !== 'approved' ? 'unlisted' : status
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
