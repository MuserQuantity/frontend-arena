'use client'

import { MODEL_ICONS } from '@/lib/constants'
import { Input } from '@/components/ui/input'
import { Field, SelectInput } from '@/components/form-bits'
import { ModelIcon } from '@/components/ledger'
import { useI18n } from '@/components/i18n/provider'

export type ModelDraft = {
  id: string
  name: string
  vendor: string
  icon: string
  color: string
  releaseDate: string
  description: string
  status: string
  sortOrder: number
}

export function ModelFields({ draft, idEditable }: { draft: ModelDraft; idEditable: boolean }) {
  const { t } = useI18n()
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label={t('模型 ID')} htmlFor="m-id" hint={t('小写字母、数字、连字符；创建后不可修改')}>
        {idEditable ? (
          <Input id="m-id" name="id" required defaultValue={draft.id} pattern="[a-z0-9][a-z0-9\-]{1,48}" className="font-mono" />
        ) : (
          <>
            <Input id="m-id" value={draft.id} readOnly disabled className="font-mono" />
            <input type="hidden" name="id" value={draft.id} />
          </>
        )}
      </Field>
      <Field label={t('显示名称')} htmlFor="m-name" hint={t('不含思考强度，强度随结果提交')}>
        <Input id="m-name" name="name" required maxLength={60} defaultValue={draft.name} />
      </Field>
      <Field label={t('厂商')} htmlFor="m-vendor">
        <Input id="m-vendor" name="vendor" maxLength={40} defaultValue={draft.vendor} />
      </Field>
      <Field label={t('图标')} htmlFor="m-icon" hint={t('未匹配时显示首字母')}>
        <SelectInput
          id="m-icon"
          name="icon"
          defaultValue={draft.icon}
          options={[
            { value: '', label: t('首字母') },
            ...MODEL_ICONS.map((icon) => ({
              value: icon,
              label: (
                <span className="flex items-center gap-2">
                  <ModelIcon model={{ name: icon, icon, color: '' }} size={14} />
                  {icon}
                </span>
              ),
            })),
          ]}
        />
      </Field>
      <Field label={t('品牌色')} htmlFor="m-color">
        <div className="flex items-center gap-3">
          <input
            id="m-color"
            name="color"
            type="color"
            defaultValue={draft.color}
            className="control w-14 shrink-0 cursor-pointer p-1 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-sm [&::-webkit-color-swatch]:border-0"
          />
          <span className="text-[12px] text-text-dim">{t('用于占位缩略图和卡片悬停光效')}</span>
        </div>
      </Field>
      <Field label={t('发布时间')} htmlFor="m-release">
        <Input id="m-release" name="releaseDate" maxLength={20} placeholder="2026-11" defaultValue={draft.releaseDate} />
      </Field>
      <Field label={t('状态')} htmlFor="m-status">
        <SelectInput
          id="m-status"
          name="status"
          defaultValue={draft.status}
          options={[
            { value: 'active', label: t('启用') },
            { value: 'hidden', label: t('停用') },
          ]}
        />
      </Field>
      <Field label={t('同一发布日期内的排序')} htmlFor="m-sort">
        <Input id="m-sort" name="sortOrder" type="number" min={0} defaultValue={draft.sortOrder} className="font-mono" />
      </Field>
      <Field label={t('简介')} htmlFor="m-desc" className="sm:col-span-2">
        <Input id="m-desc" name="description" maxLength={400} defaultValue={draft.description} />
      </Field>
    </div>
  )
}
