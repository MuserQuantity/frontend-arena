'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { updateHarnessSettings } from '@/app/actions/admin'
import type { HarnessSettings } from '@/lib/harness/settings'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { CheckboxRow, Field, LedgerButton, NativeSelect } from '@/components/form-bits'

export function HarnessSettingsForm({
  settings,
  judgeModels,
}: {
  settings: HarnessSettings
  judgeModels: string[]
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [approve, setApprove] = useState(Math.round(settings.approveThreshold * 100))
  const [reject, setReject] = useState(Math.round(settings.rejectThreshold * 100))
  const models = judgeModels.includes(settings.model) ? judgeModels : [settings.model, ...judgeModels]

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        startTransition(async () => {
          const res = await updateHarnessSettings(fd)
          if (res.ok) {
            toast.success(res.message ?? '已保存')
            router.refresh()
          } else toast.error(res.error)
        })
      }}
    >
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-[15px] font-semibold text-text">AI 审核</legend>
        <CheckboxRow
          name="enabled"
          label="启用 AI 自动审核"
          description="关闭后，通过确定性检查的提交会全部转交管理员人工审核。"
          defaultChecked={settings.enabled}
        />
        <Field label="审核模型（AI Gateway）" htmlFor="h-model" hint="通过 Vercel AI Gateway 调用，需要在服务环境变量中配置 AI_GATEWAY_API_KEY；未配置时提交会转交人工审核。">
          <NativeSelect id="h-model" name="model" defaultValue={settings.model}>
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            label={`自动通过阈值 · ${approve}%`}
            htmlFor="h-approve"
            hint="AI 建议通过且置信度不低于该值时自动上架，否则转人工。"
          >
            <input
              id="h-approve"
              name="approveThreshold"
              type="range"
              min={50}
              max={100}
              value={approve}
              onChange={(e) => setApprove(Number(e.target.value))}
              className="w-full accent-[var(--brand)]"
            />
          </Field>
          <Field
            label={`自动拒绝阈值 · ${reject}%`}
            htmlFor="h-reject"
            hint="AI 建议拒绝且置信度不低于该值时自动拒绝，否则转人工。"
          >
            <input
              id="h-reject"
              name="rejectThreshold"
              type="range"
              min={50}
              max={100}
              value={reject}
              onChange={(e) => setReject(Number(e.target.value))}
              className="w-full accent-[var(--brand)]"
            />
          </Field>
        </div>
        <Field label="补充审核标准" htmlFor="h-rubric" hint="会追加到 AI 审核的系统提示中，例如风格偏好、禁止的题材等。">
          <Textarea
            id="h-rubric"
            name="rubric"
            maxLength={4000}
            defaultValue={settings.rubric}
            className="min-h-28"
            placeholder="例如：结果必须适配移动端；不接受纯静态截图式页面。"
          />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-4 border-t border-border pt-8">
        <legend className="mb-3 text-[15px] font-semibold text-text">执行时间</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="默认执行时限（分钟）" htmlFor="h-default" hint="新建提示词时的默认时限。">
            <Input
              id="h-default"
              name="defaultTimeLimitMin"
              type="number"
              min={1}
              max={240}
              defaultValue={Math.round(settings.defaultTimeLimitSec / 60)}
              className="font-mono"
            />
          </Field>
          <Field label="最大执行时限（分钟）" htmlFor="h-max" hint="用户能设置的最长时限；超时的结果会被直接拒绝。">
            <Input
              id="h-max"
              name="maxTimeLimitMin"
              type="number"
              min={1}
              max={240}
              defaultValue={Math.round(settings.maxTimeLimitSec / 60)}
              className="font-mono"
            />
          </Field>
        </div>
      </fieldset>

      <div className="flex justify-end border-t border-border pt-5">
        <LedgerButton type="submit" variant="solid" disabled={pending}>
          {pending ? '保存中…' : '保存设置'}
        </LedgerButton>
      </div>
    </form>
  )
}
