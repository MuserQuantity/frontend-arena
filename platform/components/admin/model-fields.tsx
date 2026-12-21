'use client'

import { MODEL_ICONS } from '@/lib/constants'
import { Input } from '@/components/ui/input'
import { Field, NativeSelect } from '@/components/form-bits'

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
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="模型 ID" htmlFor="m-id" hint="小写字母、数字、连字符；创建后不可修改">
        {idEditable ? (
          <Input id="m-id" name="id" required defaultValue={draft.id} pattern="[a-z0-9][a-z0-9-]{1,48}" className="font-mono" />
        ) : (
          <>
            <Input id="m-id" value={draft.id} readOnly disabled className="font-mono" />
            <input type="hidden" name="id" value={draft.id} />
          </>
        )}
      </Field>
      <Field label="显示名称" htmlFor="m-name" hint="不含思考强度，强度随结果提交">
        <Input id="m-name" name="name" required maxLength={60} defaultValue={draft.name} />
      </Field>
      <Field label="厂商" htmlFor="m-vendor">
        <Input id="m-vendor" name="vendor" maxLength={40} defaultValue={draft.vendor} />
      </Field>
      <Field label="图标" htmlFor="m-icon" hint="未匹配时显示首字母">
        <NativeSelect id="m-icon" name="icon" defaultValue={draft.icon}>
          <option value="">首字母</option>
          {MODEL_ICONS.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="品牌色" htmlFor="m-color">
        <div className="flex items-center gap-2">
          <input
            id="m-color"
            name="color"
            type="color"
            defaultValue={draft.color}
            className="h-9 w-12 shrink-0 cursor-pointer border border-input bg-bg p-1"
          />
          <span className="font-mono text-[11px] text-text-dim">用于占位缩略图</span>
        </div>
      </Field>
      <Field label="发布时间" htmlFor="m-release">
        <Input id="m-release" name="releaseDate" maxLength={20} placeholder="2026-11" defaultValue={draft.releaseDate} />
      </Field>
      <Field label="状态" htmlFor="m-status">
        <NativeSelect id="m-status" name="status" defaultValue={draft.status}>
          <option value="active">启用</option>
          <option value="hidden">停用</option>
        </NativeSelect>
      </Field>
      <Field label="同一发布日期内的排序" htmlFor="m-sort">
        <Input id="m-sort" name="sortOrder" type="number" min={0} defaultValue={draft.sortOrder} className="font-mono" />
      </Field>
      <Field label="简介" htmlFor="m-desc" className="sm:col-span-2">
        <Input id="m-desc" name="description" maxLength={400} defaultValue={draft.description} />
      </Field>
    </div>
  )
}
