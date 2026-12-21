import type { BoardModel } from '@/lib/data'
import { pad2 } from '@/lib/format'
import { ModelIcon, Stat } from '@/components/ledger'
import { OrbitSky } from './orbit-sky'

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
    <section className="relative isolate border-b border-border pb-10 pt-12 sm:pt-16">
      <h1 className="max-w-[68%] text-balance text-[clamp(21px,6.6vw,34px)] font-semibold leading-[1.15] tracking-[-0.02em] text-text md:max-w-[61%] md:text-[clamp(34px,4.5vw,52px)] lg:max-w-[min(22ch,67%)]">
        同一条提示词，<span className="max-lg:block">实测各大模型的</span>前端与 3D 场景实力
      </h1>
      <p className="mt-5 max-w-[62ch] text-pretty text-[15px] leading-relaxed text-text-muted md:max-w-[min(62ch,60%)]">
        每个结果均由模型基于单条提示词一次性生成，并在限定执行时间内完成。社区提交的提示词与结果经 AI
        自动审核、管理员复核后上架。点开任意卡片即可在隔离沙箱中体验完整的交互结果，并在模型之间并排切换对比。
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 md:gap-x-3 lg:gap-x-6">
        <div className="flex items-center gap-3">
          <span className="eyebrow shrink-0">模型阵容</span>
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 md:max-lg:gap-1">
            {vendors.map((v) => (
              <span
                key={v.model.id}
                title={v.names}
                className="flex size-6 items-center justify-center border border-border bg-surface text-text sm:size-7"
              >
                <ModelIcon model={v.model} size={15} />
                <span className="sr-only">{v.names}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-1 items-center gap-6 whitespace-nowrap md:max-lg:gap-4">
          <Stat label="提示词" value={pad2(promptCount)} />
          <Stat label="模型" value={pad2(models.length)} />
          <Stat label="结果" value={String(resultCount)} />
          <OrbitSky />
        </div>
      </div>
    </section>
  )
}
