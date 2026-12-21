import type { BoardModel } from '@/lib/data'
import { pad2 } from '@/lib/format'
import { ModelIcon, Stat } from '@/components/ledger'

export function Hero({
  models,
  promptCount,
  resultCount,
}: {
  models: BoardModel[]
  promptCount: number
  resultCount: number
}) {
  // One roster icon per vendor icon; the tooltip lists every model sharing it.
  const vendors = models
    .filter((m, i) => !m.icon || models.findIndex((x) => x.icon === m.icon) === i)
    .map((m) => ({
      model: m,
      names: m.icon
        ? models
            .filter((x) => x.icon === m.icon)
            .map((x) => x.name)
            .join(' · ')
        : m.name,
    }))

  return (
    <section className="border-b border-border pb-10 pt-12 sm:pt-16">
      <h1 className="max-w-[22ch] text-balance text-[clamp(30px,5.2vw,52px)] font-semibold leading-[1.1] tracking-[-0.02em] text-text">
        同一条提示词，实测各大模型的前端与 3D 场景实力
      </h1>
      <p className="mt-5 max-w-[62ch] text-pretty text-[15px] leading-relaxed text-text-muted">
        每个结果均由模型基于单条提示词一次性生成，并在限定执行时间内完成。社区提交的提示词与结果经 AI
        自动审核、管理员复核后上架。点开任意卡片即可在隔离沙箱中体验完整的交互结果，并在模型之间并排切换对比。
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="flex items-center gap-3">
          <span className="eyebrow">模型阵容</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {vendors.map((v) => (
              <span
                key={v.model.id}
                title={v.names}
                className="flex h-7 w-7 items-center justify-center border border-border bg-surface text-text"
              >
                <ModelIcon model={v.model} size={15} />
                <span className="sr-only">{v.names}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-6">
          <Stat label="提示词" value={pad2(promptCount)} />
          <Stat label="模型" value={pad2(models.length)} />
          <Stat label="结果" value={String(resultCount)} />
        </div>
      </div>
    </section>
  )
}
