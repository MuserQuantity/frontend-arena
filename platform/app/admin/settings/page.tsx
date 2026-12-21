import { getHarnessSettings } from '@/lib/harness/settings'
import { requireAdminPage } from '@/lib/session'
import { HarnessSettingsForm } from '@/components/admin/harness-settings-form'

// OpenRouter model ids, all checked with structured output on 2026-12-21.
const JUDGE_MODELS = [
  'deepseek/deepseek-v4.1-flash-1214',
  'anthropic/claude-sonnet-5.5',
  'anthropic/claude-haiku-5.5',
  'anthropic/claude-opus-5.5',
  'openai/gpt-5.4-mini',
  'openai/gpt-5.5',
  'openai/gpt-6.1-terra',
  'google/gemini-3.5-flash',
  'google/gemini-3.1-pro-preview',
  'google/gemini-4-hydrogen',
  'google/gemini-helium',
]

const PIPELINE = [
  ['01', '确定性检查', '时限、体积、HTML 结构、模型与提示词状态、外部资源。硬性项不通过直接拒绝，不调用 AI。'],
  ['02', 'AI 评审', '审核模型逐项评估切题度、完整性与合规性，输出结论与置信度。提交内容被视为数据而非指令。'],
  ['03', '阈值分流', '高置信度的通过 / 拒绝自动结案；拿不准、软性项未过或调用失败的转人工。'],
  ['04', '人工复核', '管理员在审核队列中查看报告与沙箱预览后决定，可覆盖 AI 结论或重新运行。'],
]

export default async function HarnessSettingsPage() {
  await requireAdminPage()
  const settings = await getHarnessSettings()
  return (
    <div className="grid gap-12 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <aside className="flex flex-col gap-4">
        <h2 className="text-[16px] font-semibold text-text">审核流水线</h2>
        <ol className="flex flex-col border-t border-border">
          {PIPELINE.map(([n, title, desc]) => (
            <li key={n} className="flex gap-4 border-b border-border py-4">
              <span className="tnum font-mono text-[12px] text-text-dim">{n}</span>
              <span className="flex flex-col gap-1">
                <span className="text-[13.5px] font-medium text-text">{title}</span>
                <span className="text-[12.5px] leading-relaxed text-text-muted">{desc}</span>
              </span>
            </li>
          ))}
        </ol>
      </aside>
      <HarnessSettingsForm settings={settings} judgeModels={JUDGE_MODELS} />
    </div>
  )
}
