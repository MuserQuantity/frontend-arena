import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, KeyRound } from 'lucide-react'
import { CodeSample } from '@/components/code-sample'
import { PageIntro } from '@/components/ledger'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import {
  API_BASE_URL,
  CATEGORIES,
  EFFORTS,
  MAX_HTML_BYTES,
  MAX_RESULT_REQUEST_BYTES,
  MAX_THUMBNAIL_BYTES,
} from '@/lib/constants'
import type { BoardModel, SubmitPrompt } from '@/lib/data'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'API 文档',
  description:
    '用个人 API Key 读取模型和提示词，提交 HTML 与缩略图。包含参数说明、cURL 和 Python 示例、返回格式与错误码。',
}

const sections = [
  { id: 'auth', title: '快速开始' },
  { id: 'models', title: '模型', method: 'GET' },
  { id: 'prompts', title: '提示词', method: 'GET' },
  { id: 'results', title: '提交结果', method: 'POST' },
  { id: 'errors', title: '错误码' },
]

const sectionStyle =
  'grid scroll-mt-[calc(var(--topbar-h)+52px)] gap-6 border-b border-border py-10 last:border-0 lg:grid-cols-[1fr_minmax(0,1fr)] lg:gap-14 lg:py-14'
const linkStyle = 'text-text underline decoration-border-strong underline-offset-4 hover:decoration-brand'
const mib = (bytes: number) => `${bytes / 1024 / 1024} MiB`

function Fields({ rows }: { rows: [string, string, string][] }) {
  return (
    <dl className="panel mt-6 divide-y divide-border text-[13px] leading-relaxed">
      {rows.map(([name, type, description]) => (
        <div key={name} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="flex flex-wrap items-baseline gap-x-2 sm:flex-col">
            <code className="font-medium text-text">{name}</code>
            <span className="text-[12px] text-text-dim">{type}</span>
          </dt>
          <dd className="text-text-muted">{description}</dd>
        </div>
      ))}
    </dl>
  )
}

function Endpoint({ method, path, title }: { method: 'GET' | 'POST'; path: string; title: string }) {
  return (
    <h2 className="mb-4 flex flex-col gap-3">
      <span className="text-[21px] font-semibold tracking-[-0.015em]">{title}</span>
      <span className="flex items-center gap-2.5 font-mono text-[14px]">
        <span
          className={cn(
            'rounded-md px-2 py-1 text-[11.5px] leading-none font-semibold',
            method === 'GET' ? 'bg-success/12 text-success' : 'bg-brand/12 text-brand',
          )}
        >
          {method}
        </span>
        /api/v1/{path}
      </span>
    </h2>
  )
}

const pythonAuth = `import os
import requests

key = os.environ["ARENA_API_KEY"]
headers = {"Authorization": f"Bearer {key}"}`

function CatalogExamples({
  path,
  example,
}: { path: 'models'; example: BoardModel } | { path: 'prompts'; example: SubmitPrompt & { body: string } }) {
  return (
    <div className="grid min-w-0 content-start gap-3">
      <CodeSample
        label={`GET /${path} 请求`}
        code={`curl -sS "${API_BASE_URL}/${path}" \\
  -H "Authorization: Bearer $ARENA_API_KEY"`}
        python={`${pythonAuth}
response = requests.get(
    "${API_BASE_URL}/${path}",
    headers=headers, timeout=30,
)
response.raise_for_status()
print(response.json()["data"])`}
      />
      <CodeSample label="200 OK · JSON" code={JSON.stringify({ data: [example] }, null, 2)} />
    </div>
  )
}

export default function ApiDocsPage() {
  return (
    <>
      <SiteHeader />
      <main className="container overflow-x-clip pb-10 text-[14px] leading-[1.75] text-text-muted [&_h2]:text-text [&_:is(p,li,dd)_code]:rounded-md [&_:is(p,li,dd)_code]:bg-surface-strong [&_:is(p,li,dd)_code]:px-1.5 [&_:is(p,li,dd)_code]:py-0.5 [&_:is(p,li,dd)_code]:text-[0.92em] [&_:is(p,li,dd)_code]:text-text">
        <PageIntro
          title="API 文档"
          description="从脚本读取模型和提示词，把生成的 HTML 保存到个人空间或提交平台审核。API 不会替你调用模型生成页面。"
        >
          <Link href="/me?tab=api" className="btn btn-solid">
            <KeyRound /> 管理 API Key <ArrowRight />
          </Link>
        </PageIntro>
        <nav
          aria-label="API 文档目录"
          className="no-scrollbar sticky top-[calc(var(--topbar-h)-1px)] z-20 flex h-13 items-center gap-0.5 overflow-x-auto border-b border-border bg-bg/85 text-[13px] backdrop-blur-xl"
        >
          {sections.map(({ id, title, method }) => (
            <a
              key={id}
              href={`#${id}`}
              className="inline-flex h-8 shrink-0 items-center gap-2 rounded-lg px-3 font-medium text-text-dim transition-colors duration-200 first:-ml-3 hover:text-text"
            >
              {title}
              {method && (
                <span className="hidden font-mono text-[11.5px] font-normal text-text-dim md:inline">
                  {method} /{id}
                </span>
              )}
            </a>
          ))}
        </nav>

        <section id="auth" className={sectionStyle}>
          <div className="min-w-0">
            <h2 className="mb-4 text-[21px] font-semibold tracking-[-0.015em]">用个人密钥认证</h2>
            <p className="mb-4 flex flex-wrap items-baseline gap-x-3">
              <span>Base URL</span>
              <code className="break-all">{API_BASE_URL}</code>
            </p>
            <ol className="list-decimal space-y-2 pl-5 marker:text-text-dim">
              <li>
                登录
                <a href="/me?tab=api" className={linkStyle}>
                  个人空间
                </a>
                ，生成并复制 API Key。完整密钥只显示一次。
              </li>
              <li>在终端运行 Bash / Zsh 示例，按提示粘贴密钥并回车。输入不会回显。后续命令在同一终端运行。</li>
              <li>
                先读取模型和提示词，记下两个 ID，再提交 HTML。使用 Python 示例前请运行{' '}
                <code>python3 -m pip install requests</code>。
              </li>
            </ol>
          </div>
          <div className="grid min-w-0 content-start gap-3">
            <CodeSample
              label="Bash / Zsh"
              code={`printf 'Arena API Key: '
read -rs ARENA_API_KEY
export ARENA_API_KEY
printf '\\n'`}
            />
            <p className="text-[13px]">每次请求都要带上这个请求头，网页登录状态不能替代密钥：</p>
            <code className="rounded-xl bg-brand/8 px-4 py-3 text-[13px] break-all text-text">
              Authorization: Bearer &lt;你的 API Key&gt;
            </code>
            <p className="text-[13px]">
              每人仅一把有效密钥。轮换或撤销后旧密钥立即失效。不要把密钥写进 URL、浏览器代码或上传的 HTML。
            </p>
          </div>
        </section>

        <section id="models" className={sectionStyle}>
          <div className="min-w-0">
            <Endpoint method="GET" path="models" title="读取模型" />
            <p>
              无需查询参数。返回的 <code>data</code> 数组包含全部启用模型，按发布日期从新到旧排列，未知日期排在最后。
            </p>
            <Fields
              rows={[
                ['id', 'string', '提交结果时填入 modelId，不要使用展示名称。'],
                ['name', 'string', '模型展示名称。'],
                ['vendor', 'string', '模型厂商，不一定是实际调用的服务商。'],
                ['icon', 'string', '图标标识，可能为空字符串。'],
                ['color', 'string', '十六进制品牌色。'],
                ['releaseDate', 'string', 'YYYY-MM-DD，也可能只有年月、年份，或为空字符串。'],
              ]}
            />
          </div>
          <CatalogExamples
            path="models"
            example={{
              id: 'opus-5-6',
              name: 'Opus-5.6',
              vendor: 'Anthropic',
              icon: 'claude',
              color: '#d97706',
              releaseDate: '2026-12-21',
            }}
          />
        </section>

        <section id="prompts" className={sectionStyle}>
          <div className="min-w-0">
            <Endpoint method="GET" path="prompts" title="读取提示词" />
            <p>
              无需查询参数。<code>data</code>{' '}
              数组包含平台已上架的提示词和你自己的提示词，不包含其他人的私有提示词。示例正文已简化。
            </p>
            <Fields
              rows={[
                ['id', 'integer', '提交结果时填入 promptId，不是首页的题号。'],
                ['title', 'string', '提示词标题。'],
                ['body', 'string', '发送给模型的完整提示词。'],
                ['category', 'string', `题目分类：${CATEGORIES.join('、')}。`],
                ['timeLimitSec', 'integer', '生成时限，单位为秒。超时的结果不能通过上架审核。'],
                ['listed', 'boolean', 'true 表示已上架。false 时只能保存到个人空间。'],
              ]}
            />
          </div>
          <CatalogExamples
            path="prompts"
            example={{
              id: 4,
              title: 'Realistic lava lamp simulation',
              body: '用单文件 HTML 实现交互式熔岩灯。',
              category: '物理与仿真',
              timeLimitSec: 3600,
              listed: true,
            }}
          />
        </section>

        <section id="results" className={sectionStyle}>
          <div className="min-w-0">
            <Endpoint method="POST" path="results" title="提交结果" />
            <p>
              发送 <code>multipart/form-data</code> 表单，不接受 JSON。必须带 <code>Content-Length</code>
              ，含表单边界在内总计不超过 {mib(MAX_RESULT_REQUEST_BYTES)}。示例由客户端自动设置这两个请求头。
            </p>
            <Fields
              rows={[
                ['promptId', 'integer · 必填', '提示词 ID，正整数，取自 GET /prompts。'],
                ['modelId', 'string · 必填', '启用模型的 ID，取自 GET /models，最长 50 个字符。'],
                ['agent', 'string · 必填', '使用的 Harness，例如 Codex CLI。最长 80 个字符。'],
                ['provider', 'string · 必填', '实际调用的服务商，例如 OpenRouter。最长 80 个字符。'],
                [
                  'effort',
                  'string · 必填',
                  `思考强度，使用小写：${EFFORTS.join('、')}。使用模型默认设置时传 default。`,
                ],
                ['minutes', 'integer · 用时', '整分钟数，0–1440，默认 0。分钟和秒合计必须大于 0。'],
                ['seconds', 'integer · 用时', '剩余秒数，0–59，默认 0。例如 150 秒拆为 2 分 30 秒。'],
                [
                  'file',
                  'file · 二选一',
                  `UTF-8 单文件 HTML，最大 ${mib(MAX_HTML_BYTES)}。脚本、样式和资源需内联，预览时不能访问外网。`,
                ],
                [
                  'html',
                  'string · 二选一',
                  `直接传 HTML 源码，最大 ${mib(MAX_HTML_BYTES)}。同时提供时优先读取非空 file。`,
                ],
                [
                  'thumbnail',
                  'file · 可选',
                  `PNG、JPEG 或 WebP，最大 ${mib(MAX_THUMBNAIL_BYTES)}、2000 万像素。居中裁为 640 × 400。上架前需人工核对。`,
                ],
                ['notes', 'string · 可选', '备注，最长 1000 个字符。上架后公开，请勿填写敏感信息。'],
                [
                  'submitToPlatform',
                  'string · 可选',
                  '默认 false，只保存个人结果。传 true 或 on 申请上架，仅限 listed 为 true 的提示词。',
                ],
              ]}
            />
          </div>
          <div className="grid min-w-0 content-start gap-3">
            <p>
              将 <code>result.html</code> 放在当前目录，按实际运行情况替换 ID、用时和模型信息。示例只保存个人结果。
            </p>
            <CodeSample
              label="POST /results 请求"
              code={`curl -sS "${API_BASE_URL}/results" \\
  -H "Authorization: Bearer $ARENA_API_KEY" \\
  -F 'promptId=4' -F 'modelId=opus-5-6' \\
  -F 'agent=Codex CLI' -F 'provider=OpenRouter' \\
  -F 'effort=high' -F 'minutes=2' -F 'seconds=30' \\
  -F 'file=@result.html'`}
              python={`${pythonAuth}
fields = {
    "promptId": 4, "modelId": "opus-5-6",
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
print(response.json())`}
            />
            <p className="text-[13px]">
              在 cURL 命令中，附图时追加 <code>-F 'thumbnail=@preview.webp'</code>。直接传源码时，用{' '}
              <code>--form-string 'html=&lt;main&gt;Hello&lt;/main&gt;'</code> 替换文件参数。
            </p>
            <CodeSample label="201 Created · JSON" code={'{ "ok": true, "id": 123, "status": "none" }'} />
            <p>
              <code>ok</code> 为 <code>true</code> 表示创建成功，<code>id</code> 是新结果的整数 ID。<code>status</code>{' '}
              为 <code>none</code> 表示已保存到
              <a className={linkStyle} href="/me?tab=results">
                我的结果
              </a>
              ；<code>pending</code> 表示已送审，尚未公开。可在
              <a className={linkStyle} href="/me?tab=reviews">
                审核记录
              </a>
              查看进度。
            </p>
            <p className="rounded-xl bg-warning/10 px-4 py-3 text-[13px] text-text">
              每次成功提交都会新增一份结果。遇到超时，先查看个人空间再重试，以免重复提交。
            </p>
          </div>
        </section>

        <section id="errors" className={sectionStyle}>
          <div className="min-w-0">
            <h2 className="mb-4 text-[21px] font-semibold tracking-[-0.015em]">错误码与处理方式</h2>
            <p>
              先检查 HTTP 状态码。接口返回 JSON 错误时，读取 <code>error</code> 字段；部分错误没有 <code>ok</code>{' '}
              字段。
            </p>
            <Fields
              rows={[
                ['400', 'Bad Request', '检查必填项、用时、文件和思考强度。确认两个 ID 在当前密钥可读的列表中。'],
                ['401', 'Unauthorized', '检查 Bearer 前缀与密钥。密钥轮换后，记得更新脚本环境变量。'],
                ['405', 'Method Not Allowed', '方法不匹配。目录接口使用 GET，提交结果使用 POST。'],
                ['411', 'Length Required', '缺少 Content-Length。请用本地文件构造表单，不要分块传输。'],
                ['413', 'Payload Too Large', `请求体超过 ${mib(MAX_RESULT_REQUEST_BYTES)}，请缩小文件并移除多余字段。`],
                ['415', 'Unsupported Media Type', '请发送 multipart/form-data，并让客户端生成 boundary。'],
              ]}
            />
          </div>
          <div className="grid min-w-0 content-start gap-3">
            <CodeSample label="401 · 认证失败" code={'{ "error": "请提供有效的个人 API Key" }'} />
            <CodeSample label="400 · 提交校验失败" code={'{ "ok": false, "error": "请填写执行用时" }'} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
