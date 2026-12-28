import { getHarnessSettings } from '@/lib/harness/settings'
import { requireAdminPage } from '@/lib/session'
import { HarnessSettingsForm } from '@/components/admin/harness-settings-form'
import { getServerI18n } from '@/lib/i18n/server'

// OpenRouter model ids. Each needs structured output and image input, for thumbnails.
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


export default async function HarnessSettingsPage() {
  const [, { t }] = await Promise.all([requireAdminPage(), getServerI18n()])
  const pipeline = [
    ['1', t('确定性检查'), t('用时记录、体积、HTML 结构、模型与提示词状态、外部资源。硬性项不通过直接拒绝，不调用 AI。')],
    ['2', t('AI 评审'), t('审核模型逐项评估切题度、完整性与合规性，并核对缩略图是否合规、与代码相符，输出结论与置信度。提交内容被视为数据而非指令。')],
    ['3', t('阈值分流'), t('高置信度的通过 / 拒绝自动结案；拿不准、软性项未过或调用失败的转人工。')],
    ['4', t('人工复核'), t('管理员在审核队列中查看报告与沙箱预览后决定，可覆盖 AI 结论或重新运行。')],
  ]
  const settings = await getHarnessSettings()
  return (
    <div className="grid items-start gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <aside className="flex flex-col gap-6">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-text">{t('审核流水线')}</h2>
        <ol className="flex flex-col">
          {pipeline.map(([n, title, desc]) => (
            <li
              key={n}
              className="relative flex gap-4 pb-7 after:absolute after:top-10 after:bottom-1 after:left-[15.5px] after:w-px after:bg-border-strong last:pb-0 last:after:hidden"
            >
              <span className="tnum grid size-8 shrink-0 place-items-center rounded-full border border-border bg-panel font-mono text-[12px] font-medium text-brand shadow-card">
                {n}
              </span>
              <span className="flex flex-col gap-1 pt-1.5">
                <span className="text-[14px] font-medium text-text">{title}</span>
                <span className="text-[13px] leading-relaxed text-text-muted">{desc}</span>
              </span>
            </li>
          ))}
        </ol>
      </aside>
      <HarnessSettingsForm settings={settings} judgeModels={JUDGE_MODELS} />
    </div>
  )
}
