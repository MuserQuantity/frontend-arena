'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { updateHarnessSettings } from '@/app/actions/admin'
import type { HarnessSettings } from '@/lib/harness/settings'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, Field, LedgerButton, SelectInput } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'

const RANGE_MIN = 50

/** Confidence threshold as a percentage, with its value at the end of the track. */
function Threshold({
  id,
  name,
  label,
  hint,
  initial,
}: {
  id: string
  name: string
  label: string
  hint: string
  initial: number
}) {
  const [value, setValue] = useState(Math.round(initial * 100))
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="flex h-10 items-center gap-4">
        <input
          id={id}
          name={name}
          type="range"
          min={RANGE_MIN}
          max={100}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className="range"
          style={{ '--fill': `${((value - RANGE_MIN) / (100 - RANGE_MIN)) * 100}%` } as React.CSSProperties}
        />
        <output htmlFor={id} className="tnum w-12 text-right font-mono text-[15px] font-medium text-text">
          {value}%
        </output>
      </div>
    </Field>
  )
}

export function HarnessSettingsForm({
  settings,
  judgeModels,
}: {
  settings: HarnessSettings
  judgeModels: string[]
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const models = judgeModels.includes(settings.model) ? judgeModels : [settings.model, ...judgeModels]

  return (
    <form
      className="panel overflow-hidden"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(async () => {
          const res = await updateHarnessSettings(fd)
          if (res.ok) {
            toast.success(res.message ?? t('已保存'))
            router.refresh()
          } else toast.error(res.error)
        })
      }}
    >
      {/* A floated legend sits inside the padding in every browser; Safari ignores that on a flex fieldset. */}
      <fieldset className="p-6">
        <legend className="float-left mb-6 w-full text-[15px] font-semibold text-text">{t('AI 审核')}</legend>
        <div className="clear-both flex flex-col gap-6">
          <CheckboxRow
            name="enabled"
            label={t('启用 AI 自动审核')}
            description={t('关闭后，通过确定性检查的提交会全部转交管理员人工审核。')}
            defaultChecked={settings.enabled}
          />
          <Field label={t('审核模型（OpenRouter）')} htmlFor="h-model" hint={t('通过 OpenRouter 调用，需要在服务环境变量中配置 OPENROUTER_API_KEY；未配置或调用失败时提交会转交人工审核。')}>
            <SelectInput
              id="h-model"
              name="model"
              defaultValue={settings.model}
              options={models.map((m) => ({ value: m, label: m }))}
            />
          </Field>
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-10">
            <Threshold
              id="h-approve"
              name="approveThreshold"
              label={t('自动通过阈值')}
              hint={t('AI 建议通过且置信度不低于该值时自动上架，否则转人工。')}
              initial={settings.approveThreshold}
            />
            <Threshold
              id="h-reject"
              name="rejectThreshold"
              label={t('自动拒绝阈值')}
              hint={t('AI 建议拒绝且置信度不低于该值时自动拒绝，否则转人工。')}
              initial={settings.rejectThreshold}
            />
          </div>
          <Field label={t('补充审核标准')} htmlFor="h-rubric" hint={t('会追加到 AI 审核的系统提示中，例如风格偏好、禁止的题材等。')}>
            <Textarea
              id="h-rubric"
              name="rubric"
              maxLength={4000}
              defaultValue={settings.rubric}
              className="min-h-28"
              placeholder={t('例如：结果必须适配移动端；不接受纯静态截图式页面。')}
            />
          </Field>
        </div>
      </fieldset>

      <div className="flex justify-end border-t border-border bg-surface/80 px-6 py-3.5">
        <LedgerButton type="submit" variant="solid" className="h-9 px-4" disabled={pending}>
          {pending ? t('保存中…') : t('保存设置')}
        </LedgerButton>
      </div>
    </form>
  )
}
