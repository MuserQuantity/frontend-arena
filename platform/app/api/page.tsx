import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, FileText, KeyRound } from 'lucide-react'
import { AgentPromptBuilder } from '@/components/agent-prompt'
import { CodeSample } from '@/components/code-sample'
import { CopyButton } from '@/components/copy-button'
import { PageIntro } from '@/components/ledger'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getKeyInfo } from '@/lib/api-key'
import {
  apiMarkdown,
  API_MARKDOWN_URL,
  errorRows,
  EXAMPLES,
  mib,
  modelFields,
  promptFields,
  resultFields,
  resultPreviewNote,
  type FieldRow,
} from '@/lib/api-docs'
import { getServerI18n } from '@/lib/i18n/server'
import { API_BASE_URL, MAX_RESULT_REQUEST_BYTES, SITE_NAME } from '@/lib/constants'
import { getActiveModels, getAgentPrompts } from '@/lib/data'
import { getViewer } from '@/lib/session'
import { DEFAULT_OG_IMAGE, SITE_URL } from '@/lib/share'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getServerI18n()
  const description = t('用个人 API Key 读取模型和提示词，提交 HTML 与缩略图。包含参数说明、cURL 和 Python 示例、返回格式与错误码。')
  const title = `${t('API 文档')} · ${SITE_NAME}`
  return {
    title: t('API 文档'),
    description,
    alternates: { types: { 'text/markdown': API_MARKDOWN_URL } },
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      siteName: SITE_NAME,
      url: `${SITE_URL}/api`,
      title,
      description,
      images: [{ ...DEFAULT_OG_IMAGE, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  }
}

const sectionStyle =
  'grid scroll-mt-[calc(var(--topbar-h)+52px)] gap-6 border-b border-border py-10 last:border-0 lg:grid-cols-[1fr_minmax(0,1fr)] lg:gap-14 lg:py-14'
const linkStyle = 'text-text underline decoration-border-strong underline-offset-4 hover:decoration-brand'

function Fields({ rows }: { rows: FieldRow[] }) {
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

function CatalogExamples({ path, requestLabel }: { path: 'models' | 'prompts'; requestLabel: string }) {
  const { curl, python, response } = EXAMPLES[path]
  return (
    <div className="grid min-w-0 content-start gap-3">
      <CodeSample label={requestLabel} code={curl} python={python} />
      <CodeSample label="200 OK · JSON" code={response} />
    </div>
  )
}

export default async function ApiDocsPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string; model?: string }>
}) {
  const [{ prompt: promptParam, model: modelParam }, viewer, models, { locale, t }] = await Promise.all([
    searchParams,
    getViewer(),
    getActiveModels(),
    getServerI18n(),
  ])
  const [agentPrompts, keyInfo] = await Promise.all([
    getAgentPrompts(viewer?.id),
    viewer ? getKeyInfo(viewer.id) : null,
  ])
  const initialPromptId = typeof promptParam === 'string' ? promptParam : null
  const initialModelId = typeof modelParam === 'string' ? modelParam.trim() : null
  const markdown = apiMarkdown(locale)
  const sections = [
    { id: 'quick-run', title: t('让 AI 直接跑') },
    { id: 'auth', title: t('快速开始') },
    { id: 'models', title: t('模型'), method: 'GET' },
    { id: 'prompts', title: t('提示词'), method: 'GET' },
    { id: 'results', title: t('提交结果'), method: 'POST' },
    { id: 'errors', title: t('错误码') },
  ]

  return (
    <>
      <SiteHeader />
      <main className="container overflow-x-clip pb-10 text-[14px] leading-[1.75] text-text-muted [&_h2]:text-text [&_:is(p,li,dd)_code]:rounded-md [&_:is(p,li,dd)_code]:bg-surface-strong [&_:is(p,li,dd)_code]:px-1.5 [&_:is(p,li,dd)_code]:py-0.5 [&_:is(p,li,dd)_code]:text-[0.92em] [&_:is(p,li,dd)_code]:text-text">
        <PageIntro
          title={t('API 文档')}
          description={t('可以直接选好题目与模型一键复制提示词让 AI 编程工具自动执行，也可以从脚本读取模型和提示词并提交结果。API 不会替你调用模型生成页面。')}
        >
          <a href="/api.md" className="btn btn-ghost">
            <FileText /> {t('查看 Markdown')}
          </a>
          <CopyButton text={markdown}>{t('复制全文给 AI')}</CopyButton>
          <Link href="/me?tab=api" className="btn btn-solid">
            <KeyRound /> {t('管理 API Key')} <ArrowRight />
          </Link>
        </PageIntro>
        <nav
          aria-label={t('API 文档目录')}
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

        <section id="quick-run" className="scroll-mt-[calc(var(--topbar-h)+52px)] border-b border-border py-10 lg:py-14">
          <div className="mb-6 max-w-[68ch]">
            <h2 className="mb-2.5 text-[21px] font-semibold tracking-[-0.015em]">{t('直接让 AI 跑任务')}</h2>
            <p>
              {t('不必手写脚本。在下方选好题目、模型和思考强度，一键复制提示词并粘贴到 Claude Code、Codex CLI、Cursor 等工具，AI 会按本文档自动读取题目、从零独立完成页面并提交结果。')}
            </p>
          </div>
          <AgentPromptBuilder
            prompts={agentPrompts}
            models={models}
            initialPromptId={initialPromptId}
            initialModelId={initialModelId}
            signedIn={Boolean(viewer)}
            keyInfo={keyInfo ? { suffix: keyInfo.suffix, stored: keyInfo.stored } : null}
            layout="inline"
          />
        </section>

        <section id="auth" className={sectionStyle}>
          <div className="min-w-0">
            <h2 className="mb-4 text-[21px] font-semibold tracking-[-0.015em]">{t('用个人密钥认证')}</h2>
            <p className="mb-4 flex flex-wrap items-baseline gap-x-3">
              <span>Base URL</span>
              <code className="break-all">{API_BASE_URL}</code>
            </p>
            <ol className="list-decimal space-y-2 pl-5 marker:text-text-dim">
              <li>
                {t('登录{workspace}，生成并复制 API Key。密钥默认隐藏，可随时回来复制、轮换或撤销。').split('{workspace}')[0]}
                <a href="/me?tab=api" className={linkStyle}>
                  {t('个人空间')}
                </a>
                {t('登录{workspace}，生成并复制 API Key。密钥默认隐藏，可随时回来复制、轮换或撤销。').split('{workspace}')[1]}
              </li>
              <li>{t('在终端运行 Bash / Zsh 示例，按提示粘贴密钥并回车。输入不会回显。后续命令在同一终端运行。')}</li>
              <li>
                {t('先读取模型和提示词，记下两个 ID，再提交 HTML。使用 Python 示例前请运行 python3 -m pip install requests。')}
              </li>
            </ol>
          </div>
          <div className="grid min-w-0 content-start gap-3">
            <CodeSample label="Bash / Zsh" code={EXAMPLES.setKey} />
            <p className="text-[13px]">{t('每次请求都要带上这个请求头，网页登录状态不能替代密钥：')}</p>
            <code className="rounded-xl bg-brand/8 px-4 py-3 text-[13px] break-all text-text">
              Authorization: Bearer &lt;{t('你的 API Key')}&gt;
            </code>
            <p className="text-[13px]">
              {t('每人仅一把有效密钥。轮换或撤销后旧密钥立即失效。不要把密钥写进 URL、浏览器代码或上传的 HTML。')}
            </p>
          </div>
        </section>

        <section id="models" className={sectionStyle}>
          <div className="min-w-0">
            <Endpoint method="GET" path="models" title={t('读取模型')} />
            <p>
              {t('无需查询参数。返回的 data 数组包含全部启用模型，按发布日期从新到旧排列，未知日期排在最后。')}
            </p>
            <Fields rows={modelFields(locale)} />
          </div>
          <CatalogExamples path="models" requestLabel={t('GET /{path} 请求', { path: 'models' })} />
        </section>

        <section id="prompts" className={sectionStyle}>
          <div className="min-w-0">
            <Endpoint method="GET" path="prompts" title={t('读取提示词')} />
            <p>
              {t('默认返回平台已上架的提示词和你自己的提示词。已知完整标识时，使用 ?publicId={publicId} 只取一道题。不存在或无权查看时，data 为空数组。')}
            </p>
            <Fields rows={promptFields(locale)} />
          </div>
          <CatalogExamples path="prompts" requestLabel={t('GET /{path} 请求', { path: 'prompts' })} />
        </section>

        <section id="results" className={sectionStyle}>
          <div className="min-w-0">
            <Endpoint method="POST" path="results" title={t('提交结果')} />
            <p>
              {t('发送 multipart/form-data 表单，不接受 JSON。必须带 Content-Length，含表单边界在内总计不超过 {size}。示例由客户端自动设置这两个请求头。', { size: mib(MAX_RESULT_REQUEST_BYTES) })}
            </p>
            <Fields rows={resultFields(locale)} />
          </div>
          <div className="grid min-w-0 content-start gap-3">
            <p>
              {t('将 result.html 放在当前目录，按实际运行情况替换 ID、用时和模型信息。示例只保存个人结果。')}
            </p>
            <CodeSample label={t('POST /results 请求')} code={EXAMPLES.results.curl} python={EXAMPLES.results.python} />
            <p className="text-[13px]">
              {t("在 cURL 命令中，附图时追加 -F 'thumbnail=@preview.webp'。直接传源码时，用 --form-string 'html=<main>Hello</main>' 替换文件参数。")}
            </p>
            <CodeSample label="201 Created · JSON" code={EXAMPLES.results.response} />
            <p>
              {t('创建成功后，直接打开 previewUrl 返回的完整网址，无需额外参数，也不要用数字 id 拼接。')}
              {resultPreviewNote(locale)}
            </p>
            <p>
              {t('status 为 none 表示已保存到')}
              <a className={linkStyle} href="/me?tab=results">
                {t('我的结果')}
              </a>
              {t('；pending 表示已送审，尚未公开。可在')}
              <a className={linkStyle} href="/me?tab=reviews">
                {t('审核记录')}
              </a>
              {t('查看进度。')}
            </p>
            <p className="rounded-xl bg-warning/10 px-4 py-3 text-[13px] text-text">
              {t('每次成功提交都会新增一份结果。遇到超时，先查看个人空间再重试，以免重复提交。')}
            </p>
          </div>
        </section>

        <section id="errors" className={sectionStyle}>
          <div className="min-w-0">
            <h2 className="mb-4 text-[21px] font-semibold tracking-[-0.015em]">{t('错误码与处理方式')}</h2>
            <p>
              {t('先检查 HTTP 状态码。接口返回 JSON 错误时，读取 error 字段；部分错误没有 ok 字段。')}
            </p>
            <Fields rows={errorRows(locale)} />
          </div>
          <div className="grid min-w-0 content-start gap-3">
            <CodeSample label={t('401 · 认证失败')} code={EXAMPLES.unauthorized} />
            <CodeSample label={t('400 · 提交校验失败')} code={EXAMPLES.invalid} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
