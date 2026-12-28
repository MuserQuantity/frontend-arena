import Link from 'next/link'
import type { BoardModel } from '@/lib/data'
import { getServerI18n } from '@/lib/i18n/server'
import { ModelIcon, Stat } from '@/components/ledger'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { OrbitSky } from './orbit-sky'

export async function Hero({
  models,
  promptCount,
  resultCount,
}: {
  models: BoardModel[]
  promptCount: number
  resultCount: number
}) {
  const { locale, t } = await getServerI18n()
  // One roster icon per vendor icon; the tooltip lists every model sharing it.
  const vendors = models
    .filter((m, i) => !m.icon || models.findIndex((x) => x.icon === m.icon) === i)
    .map((m) => ({
      model: m,
      names: m.icon ? models.filter((x) => x.icon === m.icon).map((x) => x.name) : [m.name],
    }))

  return (
    <section className="relative isolate pb-12 pt-14 sm:pt-20">
      <h1 className="max-w-[68%] animate-rise text-balance text-[clamp(21px,6.6vw,34px)] font-semibold leading-[1.15] tracking-[-0.025em] text-text md:max-w-[61%] md:text-[clamp(34px,4.5vw,54px)] lg:max-w-[min(22ch,67%)]">
        {locale === 'en' ? (
          <>
            One prompt, <span className="max-lg:block">real-world tests of</span> frontend and 3D scene generation
          </>
        ) : (
          <>
            同一条提示词，<span className="max-lg:block">实测各大模型的</span>前端与 3D 场景实力
          </>
        )}
      </h1>
      <p className="mt-6 max-w-[62ch] animate-rise text-pretty text-[15px] leading-[1.75] text-text-muted [animation-delay:70ms] md:max-w-[min(62ch,60%)]">
        {t('每个结果均由模型基于单条提示词一次性生成，并记录实际生成用时。社区提交的提示词与结果经 AI 自动审核、管理员复核后上架。每题按提交时间从新到旧展示，点开卡片即可体验交互，或选择两份结果分屏对比。')}
        {locale === 'en' ? (
          <>
            {' '}You can also use{' '}
            <Link href="/check" className="mx-1 whitespace-nowrap text-brand underline-offset-4 hover:underline">
              Quick Check
            </Link>{' '}
            without signing in.
          </>
        ) : (
          <>
            也可免登录使用
            <Link href="/check" className="mx-1 whitespace-nowrap text-brand underline-offset-4 hover:underline">
              模型快测
            </Link>
            。
          </>
        )}
      </p>

      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-6">
        <TooltipProvider>
          <div
            role="list"
            aria-label={t('模型阵容')}
            className="dock flex animate-rise flex-wrap items-center gap-1.5 [animation-delay:140ms]"
          >
            {vendors.map(({ model, names }) => (
              <Tooltip key={model.id}>
                <TooltipTrigger render={<span role="listitem" />} className="tile size-8 rounded-[10px]">
                  <ModelIcon model={model} size={17} />
                  <span className="sr-only">{names.join('、')}</span>
                </TooltipTrigger>
                <TooltipContent sideOffset={14}>
                  <span className="block text-[12.5px] text-text">{model.vendor || model.name}</span>
                  {names.map((name) => (
                    <span key={name} className="block font-normal text-text-dim">
                      {name}
                    </span>
                  ))}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>
        <div className="flex animate-rise items-center gap-7 whitespace-nowrap [animation-delay:210ms]">
          <Stat label={t('提示词')} value={promptCount} />
          <Stat label={t('模型')} value={models.length} />
          <Stat label={t('结果')} value={resultCount} />
        </div>
        <OrbitSky />
      </div>
    </section>
  )
}
