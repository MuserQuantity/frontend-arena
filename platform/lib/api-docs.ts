import {
  API_BASE_URL,
  CATEGORIES,
  EFFORTS,
  MAX_DAILY_REVIEWS,
  MAX_HTML_BYTES,
  MAX_OPEN_REVIEWS,
  MAX_RESULT_REQUEST_BYTES,
  MAX_THUMBNAIL_BYTES,
  SITE_NAME,
} from '@/lib/constants'
import type { BoardModel, SubmitPrompt } from '@/lib/data'

// Shared by the /api page and its Markdown version at /api.md.

const SITE_URL = new URL(API_BASE_URL).origin
export const API_MARKDOWN_URL = `${SITE_URL}/api.md`
export const RESULT_PREVIEW_NOTE =
  '获取链接不会自动上架。提示词和结果都已上架时，任何人都能打开；否则仅提交者和管理员登录后可查看。不要在网址中附加 API Key。'

export const mib = (bytes: number) => `${bytes / 1024 / 1024} MiB`

/** Name, type and description. */
export type FieldRow = [string, string, string]

export const MODEL_FIELDS: FieldRow[] = [
  ['id', 'string', '提交结果时填入 modelId，不要使用展示名称。'],
  ['name', 'string', '模型展示名称。'],
  ['vendor', 'string', '模型厂商，不一定是实际调用的服务商。'],
  ['icon', 'string', '图标标识，可能为空字符串。'],
  ['color', 'string', '十六进制品牌色。'],
  ['releaseDate', 'string', 'YYYY-MM-DD，也可能只有年月、年份，或为空字符串。'],
]

export const PROMPT_FIELDS: FieldRow[] = [
  ['publicId', 'string', '提示词的完整随机标识。提交结果时填入 promptId，不要用页面上的缩写或题号。'],
  ['id', 'integer', '兼容旧脚本的数字编号，仅限带密钥提交使用，不能用于访问网页。'],
  ['title', 'string', '提示词标题。'],
  ['body', 'string', '发送给模型的完整提示词。'],
  ['category', 'string', `题目分类：${CATEGORIES.join('、')}。`],
  ['timeLimitSec', 'integer', '生成时限，单位为秒。超时的结果不能通过上架审核。'],
  ['listed', 'boolean', 'true 表示已上架。false 时只能保存到个人空间。'],
]

export const RESULT_FIELDS: FieldRow[] = [
  ['promptId', 'string · 必填', '取自 GET /prompts 的 publicId；兼容原有整数 id。'],
  ['modelId', 'string · 必填', '启用模型的 ID，取自 GET /models，最长 50 个字符。'],
  ['agent', 'string · 必填', '使用的 Harness，例如 Codex CLI。最长 80 个字符。'],
  ['provider', 'string · 必填', '实际调用的服务商，例如 OpenRouter。最长 80 个字符。'],
  ['effort', 'string · 必填', `思考强度，使用小写：${EFFORTS.join('、')}。使用模型默认设置时传 default。`],
  ['minutes', 'integer · 用时', '整分钟数，0–1440，默认 0。分钟和秒合计必须大于 0。'],
  ['seconds', 'integer · 用时', '剩余秒数，0–59，默认 0。例如 150 秒拆为 2 分 30 秒。'],
  [
    'file',
    'file · 二选一',
    `UTF-8 单文件 HTML，最大 ${mib(MAX_HTML_BYTES)}。脚本、样式和资源需内联，预览时不能访问外网。`,
  ],
  ['html', 'string · 二选一', `直接传 HTML 源码，最大 ${mib(MAX_HTML_BYTES)}。同时提供时优先读取非空 file。`],
  [
    'thumbnail',
    'file · 可选',
    `PNG、JPEG 或 WebP，最大 ${mib(MAX_THUMBNAIL_BYTES)}、2000 万像素。居中裁为 640 × 400。需为该结果的运行截图，上架前会核对。`,
  ],
  ['notes', 'string · 可选', '备注，最长 1000 个字符。上架后公开，请勿填写敏感信息。'],
  [
    'submitToPlatform',
    'string · 可选',
    `默认 false，只保存个人结果。传 true 或 on 申请上架，仅限 listed 为 true 的提示词。每人最多 ${MAX_OPEN_REVIEWS} 个申请同时待审，24 小时内最多提交 ${MAX_DAILY_REVIEWS} 次。`,
  ],
]

export const ERROR_ROWS: FieldRow[] = [
  ['400', 'Bad Request', '检查必填项、用时、文件和思考强度。确认两个 ID 在当前密钥可读的列表中。'],
  ['401', 'Unauthorized', '检查 Bearer 前缀与密钥。密钥轮换后，记得更新脚本环境变量。'],
  ['405', 'Method Not Allowed', '方法不匹配。目录接口使用 GET，提交结果使用 POST。'],
  ['411', 'Length Required', '缺少 Content-Length。请用本地文件构造表单，不要分块传输。'],
  ['413', 'Payload Too Large', `请求体超过 ${mib(MAX_RESULT_REQUEST_BYTES)}，请缩小文件并移除多余字段。`],
  ['415', 'Unsupported Media Type', '请发送 multipart/form-data，并让客户端生成 boundary。'],
  [
    '429',
    'Too Many Requests',
    '读取过于频繁时，按 Retry-After 指示的秒数等待。若送审次数达到上限，本次结果没有保存；可稍后再试或只保存个人结果。',
  ],
]

const pythonAuth = `import os
import requests

key = os.environ["ARENA_API_KEY"]
headers = {"Authorization": f"Bearer {key}"}`

const catalogRequest = (path: string) => ({
  curl: `curl -sS "${API_BASE_URL}/${path}" \\
  -H "Authorization: Bearer $ARENA_API_KEY"`,
  python: `${pythonAuth}
response = requests.get(
    "${API_BASE_URL}/${path}",
    headers=headers, timeout=30,
)
response.raise_for_status()
print(response.json()["data"])`,
})

const exampleModel: BoardModel = {
  id: 'opus-5-6',
  name: 'Opus-5.6',
  vendor: 'Anthropic',
  icon: 'claude',
  color: '#d97706',
  releaseDate: '2026-12-21',
}

const examplePrompt: SubmitPrompt = {
  id: 4,
  publicId: '06b4e6a8-e5a2-45b0-8124-79bf190a64c0',
  title: 'Realistic lava lamp simulation',
  body: '用单文件 HTML 实现交互式熔岩灯。',
  category: '物理与仿真',
  timeLimitSec: 3600,
  listed: true,
}

const exampleResultId = '15959cef-21fd-4151-bddc-639fde9efb20'

export const EXAMPLES = {
  setKey: `printf 'Arena API Key: '
read -rs ARENA_API_KEY
export ARENA_API_KEY
printf '\\n'`,
  models: { ...catalogRequest('models'), response: JSON.stringify({ data: [exampleModel] }, null, 2) },
  prompts: { ...catalogRequest('prompts'), response: JSON.stringify({ data: [examplePrompt] }, null, 2) },
  results: {
    curl: `curl -sS "${API_BASE_URL}/results" \\
  -H "Authorization: Bearer $ARENA_API_KEY" \\
  -F 'promptId=${examplePrompt.publicId}' -F 'modelId=opus-5-6' \\
  -F 'agent=Codex CLI' -F 'provider=OpenRouter' \\
  -F 'effort=high' -F 'minutes=2' -F 'seconds=30' \\
  -F 'file=@result.html'`,
    python: `${pythonAuth}
fields = {
    "promptId": "${examplePrompt.publicId}", "modelId": "opus-5-6",
    "agent": "Codex CLI", "provider": "OpenRouter",
    "effort": "high", "minutes": 2, "seconds": 30,
}
with open("result.html", "rb") as page:
    response = requests.post(
        "${API_BASE_URL}/results",
        headers=headers, data=fields,
        files={"file": page}, timeout=60,
    )
response.raise_for_status()
print(response.json()["previewUrl"])`,
    response: JSON.stringify(
      {
        ok: true,
        id: 123,
        publicId: exampleResultId,
        status: 'none',
        previewUrl: `${SITE_URL}/r/${exampleResultId}`,
      },
      null,
      2,
    ),
  },
  unauthorized: '{ "error": "请提供有效的个人 API Key" }',
  invalid: '{ "ok": false, "error": "请填写执行用时" }',
}

const table = (head: FieldRow, rows: FieldRow[]) =>
  [head, ['---', '---', '---'], ...rows.map(([name, ...rest]) => [`\`${name}\``, ...rest])]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n')
const code = (language: string, text: string) => `\`\`\`${language}\n${text}\n\`\`\``
const FIELD_HEAD: FieldRow = ['字段', '类型', '说明']

/** The whole reference as one Markdown file, for AI agents and scripts. */
export const API_MARKDOWN = `# ${SITE_NAME} API

读取模型和提示词，把生成的单文件 HTML 保存到个人空间或提交平台审核。API 不会调用模型生成页面。

- Base URL：\`${API_BASE_URL}\`
- 认证：每个请求都带 \`Authorization: Bearer $ARENA_API_KEY\`，网页登录状态不能替代密钥。
- 密钥：用户登录后在 ${SITE_URL}/me?tab=api 生成，以 \`fa_\` 开头，默认隐藏且可随时复制、轮换或撤销。从环境变量 \`ARENA_API_KEY\` 读取，不要写进代码、URL 或上传的 HTML。
- 网页版文档：${SITE_URL}/api

## 调用流程

1. \`GET /models\` 取得 \`modelId\`，\`GET /prompts\` 按 \`publicId\` 匹配题目，将其作为 \`promptId\`，读取提示词正文 \`body\`。
2. 用该模型按 \`body\` 生成一个单文件 HTML，并记录实际用时。
3. \`POST /results\` 提交 HTML 和运行信息。默认只保存为个人结果，用户明确要求上架时才传 \`submitToPlatform=true\`。
4. 如果用户要求预览链接，请原样返回成功响应中的 \`previewUrl\`，无需申请上架。如需二维码，请仅用该网址在本地生成，在回复中打印二维码或展示 PNG，不要调用在线制码服务。

## GET /models

返回全部启用模型，按发布日期从新到旧排列。无查询参数。

${table(FIELD_HEAD, MODEL_FIELDS)}

${code('bash', EXAMPLES.models.curl)}

响应 200：

${code('json', EXAMPLES.models.response)}

## GET /prompts

返回平台已上架的提示词和密钥所有者自己的提示词。已知完整标识时，用
\`GET /prompts?publicId={publicId}\` 只取一道题；格式正确但不存在或无权查看时返回空数组。

${table(FIELD_HEAD, PROMPT_FIELDS)}

${code('bash', EXAMPLES.prompts.curl)}

响应 200（正文已简化）：

${code('json', EXAMPLES.prompts.response)}

## POST /results

发送 \`multipart/form-data\`，不接受 JSON。必须带 \`Content-Length\`，请求体总计不超过 ${mib(MAX_RESULT_REQUEST_BYTES)}。\`file\` 和 \`html\` 至少提供一个。

${table(FIELD_HEAD, RESULT_FIELDS)}

cURL：

${code('bash', EXAMPLES.results.curl)}

Python：

${code('python', EXAMPLES.results.python)}

响应 201：

${code('json', EXAMPLES.results.response)}

每次创建成功都会返回 \`previewUrl\`（完整的结果页地址 \`${SITE_URL}/r/{publicId}\`），无需额外参数，不能用数字 \`id\` 拼接。${RESULT_PREVIEW_NOTE}

\`status\` 为 \`none\` 表示已保存到个人空间，\`pending\` 表示已送审、尚未公开。每次成功提交都会新增一份结果。请求超时后不要直接重试，请用户先在 ${SITE_URL}/me?tab=results 确认是否已保存。

## 错误码

错误响应是 JSON 时，读取 \`error\` 字段。部分错误没有 \`ok\` 字段。

${table(['状态码', '名称', '处理方式'], ERROR_ROWS)}

${code('json', EXAMPLES.invalid)}
`
