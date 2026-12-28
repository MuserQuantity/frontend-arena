'use client'

import { Fragment, useState } from 'react'
import {
  CATEGORIES,
  CATEGORY_GROUPS,
  CATEGORY_META,
  DEFAULT_CATEGORY,
  resolveCategory,
  type Category,
} from '@/lib/constants'
import { Field } from '@/components/form-bits'
import { useI18n } from '@/components/i18n/provider'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const CATEGORY_SELECT_ITEMS = CATEGORIES.map((value) => ({ value, label: value }))

function CategorySelectField({
  id,
  name,
  initial,
  className,
}: {
  id: string
  name: string
  initial: Category
  className?: string
}) {
  const [selected, setSelected] = useState<Category>(initial)
  const { t, tv } = useI18n()
  return (
    <Field label={t('分类')} htmlFor={id} hint={tv(CATEGORY_META[selected].description)} className={className}>
      <Select
        name={name}
        items={CATEGORY_SELECT_ITEMS}
        value={selected}
        onValueChange={(next) => {
          if (next) setSelected(next as Category)
        }}
        required
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-[min(26rem,var(--available-height))] w-[min(22rem,calc(100vw-2rem))]">
          {CATEGORY_GROUPS.map((group, idx) => (
            <Fragment key={group.label}>
              {idx > 0 && <SelectSeparator />}
              <SelectGroup className="p-0">
                <SelectLabel className="eyebrow px-2.5 pt-2 pb-1">{tv(group.label)}</SelectLabel>
                {group.items.map((category) => (
                  <SelectItem key={category} value={category} className="items-start py-2">
                    <span className="flex flex-col gap-0.5 whitespace-normal">
                      <span className="font-medium leading-snug text-text">{tv(category)}</span>
                      <span className="text-[11.5px] leading-snug text-text-dim">
                        {tv(CATEGORY_META[category].description)}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectGroup>
            </Fragment>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/** Grouped prompt category picker with live scope description under the field. */
export function CategorySelect({
  id,
  name = 'category',
  defaultValue,
  className,
}: {
  id: string
  name?: string
  defaultValue?: string
  className?: string
}) {
  const initial = resolveCategory(defaultValue) ?? DEFAULT_CATEGORY
  return <CategorySelectField key={initial} id={id} name={name} initial={initial} className={className} />
}
