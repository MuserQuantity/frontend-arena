import { CATEGORIES } from '@/lib/constants'
import { TabNav } from '@/components/tab-nav'

const CATEGORY_ORDER = new Map<string, number>(CATEGORIES.map((c, i) => [c, i]))

export function CategoryFilter({
  counts,
  active,
}: {
  counts: Record<string, number>
  active?: string
}) {
  const entries = Object.entries(counts).sort(([a], [b]) => {
    const ai = CATEGORY_ORDER.get(a) ?? Number.MAX_SAFE_INTEGER
    const bi = CATEGORY_ORDER.get(b) ?? Number.MAX_SAFE_INTEGER
    return ai - bi || a.localeCompare(b, 'zh-CN')
  })
  const total = entries.reduce((sum, [, count]) => sum + count, 0)
  return (
    <TabNav
      label="分类筛选"
      active={active ?? ''}
      items={[
        { key: '', href: '/', label: '全部', count: total },
        ...entries.map(([key, count]) => ({
          key,
          href: `/?category=${encodeURIComponent(key)}`,
          label: key,
          count,
        })),
      ]}
    />
  )
}
