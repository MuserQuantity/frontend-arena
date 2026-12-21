'use client'

import { Combobox } from '@base-ui/react/combobox'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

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
  emptyText = '没有匹配的选项',
  renderItem,
}: {
  id: string
  name: string
  groups: SearchGroup<T>[]
  value: T | null
  onValueChange: (value: T | null) => void
  placeholder: string
  emptyText?: string
  renderItem?: (item: T) => React.ReactNode
}) {
  const visible = groups.filter((g) => g.items.length)
  return (
    <Combobox.Root
      items={visible}
      value={value}
      onValueChange={(next) => onValueChange(next as T | null)}
      isItemEqualToValue={(a: T, b: T) => a.value === b.value}
      filter={matches}
      name={name}
      required
      autoHighlight
    >
      <Combobox.InputGroup className="relative flex items-center">
        <Combobox.Input
          id={id}
          placeholder={placeholder}
          className="h-9 w-full border border-input bg-bg pl-2.5 pr-9 text-[13.5px] text-text outline-none transition-colors placeholder:text-text-dim focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/30"
        />
        <Combobox.Trigger
          aria-label="展开选项"
          className="absolute right-0 flex h-9 w-9 items-center justify-center text-text-dim hover:text-text"
        >
          <ChevronDown className="h-4 w-4" />
        </Combobox.Trigger>
      </Combobox.InputGroup>

      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} align="start" className="z-[60]">
          <Combobox.Popup className="w-(--anchor-width) max-w-(--available-width) border border-border-strong bg-bg shadow-lg outline-none">
            <Combobox.Empty className="px-3 py-3 text-[12.5px] text-text-dim empty:hidden">{emptyText}</Combobox.Empty>
            <Combobox.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain py-1 empty:py-0">
              {(group: SearchGroup<T>) => (
                <Combobox.Group key={group.value} items={group.items}>
                  {visible.length > 1 && (
                    <Combobox.GroupLabel className="eyebrow px-3 pb-1 pt-2 text-[10.5px]">{group.value}</Combobox.GroupLabel>
                  )}
                  <Combobox.Collection>
                    {(item: T) => (
                      <Combobox.Item
                        key={item.value}
                        value={item}
                        className={cn(
                          'relative flex cursor-default select-none items-start gap-2 py-2 pl-3 pr-8 text-[13px] text-text outline-none',
                          'data-[highlighted]:bg-surface-strong',
                        )}
                      >
                        <span className="min-w-0 flex-1">{renderItem ? renderItem(item) : item.label}</span>
                        <Combobox.ItemIndicator className="absolute right-2.5 top-2.5">
                          <Check className="h-3.5 w-3.5" />
                        </Combobox.ItemIndicator>
                      </Combobox.Item>
                    )}
                  </Combobox.Collection>
                </Combobox.Group>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}
