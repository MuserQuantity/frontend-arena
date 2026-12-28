'use client'

import { useState } from 'react'
import { Autocomplete } from '@base-ui/react/autocomplete'
import { Combobox } from '@base-ui/react/combobox'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useI18n } from '@/components/i18n/provider'

export type SearchOption = {
  value: string
  label: string
  /** Extra text matched by the search, such as a category or vendor. */
  keywords?: string
}

export type SearchGroup<T extends SearchOption> = { value: string; items: T[] }

/** Every space-separated term must appear in the label or keywords. */
function matches(option: SearchOption, query: string) {
  const haystack = `${option.label} ${option.keywords ?? ''}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((term) => haystack.includes(term))
}

/**
 * Select with a keyword filter. Submits the selected option's value under `name`.
 */
export function SearchableSelect<T extends SearchOption>({
  id,
  name,
  groups,
  value,
  onValueChange,
  placeholder,
  emptyText,
  icon,
  renderItem,
  renderPreview,
  required = true,
  clearable = false,
}: {
  id: string
  name?: string
  groups: SearchGroup<T>[]
  value: T | null
  onValueChange: (value: T | null) => void
  placeholder: string
  emptyText?: string
  /** Shown in the field instead of the search icon, such as the selected option's logo. */
  icon?: React.ReactNode
  renderItem?: (item: T) => React.ReactNode
  /** Non-interactive preview beside the list, following pointer and keyboard navigation. */
  renderPreview?: (item: T) => React.ReactNode
  required?: boolean
  clearable?: boolean
}) {
  const [highlighted, setHighlighted] = useState<T>()
  const { t } = useI18n()
  const visible = groups.filter((g) => g.items.length)
  return (
    <Combobox.Root<T>
      items={visible}
      value={value}
      onValueChange={onValueChange}
      onItemHighlighted={renderPreview ? setHighlighted : undefined}
      isItemEqualToValue={(a, b) => a.value === b.value}
      filter={matches}
      name={name}
      required={required}
      autoHighlight
    >
      <Combobox.InputGroup className="relative flex items-center">
        <span className="pointer-events-none absolute left-3 grid size-4 place-items-center text-text-dim">
          {icon ?? <Search className="size-4" strokeWidth={1.8} />}
        </span>
        <Combobox.Input
          id={id}
          placeholder={placeholder}
          className={cn('control truncate pl-9.5', clearable && value ? 'pr-16' : 'pr-10')}
        />
        {clearable && (
          <Combobox.Clear
            aria-label={t('清空选择')}
            title={t('清空')}
            className="absolute right-8 grid size-7 place-items-center rounded-md text-text-dim transition-colors hover:text-text"
          >
            <X className="size-3.5" />
          </Combobox.Clear>
        )}
        <Combobox.Trigger
          aria-label={t('展开选项')}
          className="group/trigger absolute right-1 grid size-8 place-items-center rounded-md text-text-dim transition-colors hover:text-text"
        >
          <ChevronDown className="size-4 transition-transform duration-300 ease-glide group-data-[popup-open]/trigger:rotate-180" />
        </Combobox.Trigger>
      </Combobox.InputGroup>

      <Combobox.Portal>
        <Combobox.Positioner sideOffset={6} align="start" className="group/picker z-50">
          <Combobox.Popup className="popup max-h-[min(20rem,var(--available-height))] w-(--anchor-width) max-w-(--available-width) overscroll-contain">
            <Combobox.Empty className="px-3 py-6 text-center text-[12.5px] text-text-dim empty:hidden">
              {emptyText ?? t('没有匹配的选项')}
            </Combobox.Empty>
            <Combobox.List>
              {(group: SearchGroup<T>) => (
                <Combobox.Group key={group.value} items={group.items}>
                  {visible.length > 1 && (
                    <Combobox.GroupLabel className="eyebrow px-2.5 pt-2 pb-1">{group.value}</Combobox.GroupLabel>
                  )}
                  <Combobox.Collection>
                    {(item: T) => (
                      <Combobox.Item key={item.value} value={item} className="popup-item pr-8">
                        <span className="min-w-0 flex-1">{renderItem ? renderItem(item) : item.label}</span>
                        <Combobox.ItemIndicator className="absolute right-2.5">
                          <Check className="size-3.5" />
                        </Combobox.ItemIndicator>
                      </Combobox.Item>
                    )}
                  </Combobox.Collection>
                </Combobox.Group>
              )}
            </Combobox.List>
          </Combobox.Popup>
          {renderPreview && highlighted && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-full hidden box-content w-full max-w-84 rounded-r-xl pl-4 backdrop-blur-xs sm:group-data-open/picker:block group-data-[side=bottom]/picker:top-0 group-data-[side=top]/picker:bottom-0"
            >
              {renderPreview(highlighted)}
            </div>
          )}
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}

/** Text field with suggestions. Submits whatever was typed under `name`. */
export function SuggestInput({
  id,
  name,
  suggestions,
  placeholder,
  maxLength,
  value,
  onValueChange,
  required = true,
}: {
  id: string
  name?: string
  suggestions: string[]
  placeholder: string
  maxLength: number
  value?: string
  onValueChange?: (value: string) => void
  required?: boolean
}) {
  return (
    <Autocomplete.Root
      items={suggestions}
      openOnInputClick
      {...(value !== undefined ? { value, onValueChange: (next: string) => onValueChange?.(next) } : {})}
    >
      <Autocomplete.Input
        id={id}
        name={name}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        className="control"
      />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={6} align="start" className="z-50">
          <Autocomplete.Popup className="popup max-h-[min(16rem,var(--available-height))] w-(--anchor-width) min-w-44 overscroll-contain data-empty:hidden">
            <Autocomplete.List>
              {(item: string) => (
                <Autocomplete.Item key={item} value={item} className="popup-item">
                  {item}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
