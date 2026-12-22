import { TabNav } from '@/components/tab-nav'

export function CategoryFilter({
  counts,
  active,
}: {
  counts: Record<string, number>
  active?: string
}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  return (
    <TabNav
      label="分类筛选"
      active={active ?? ''}
      items={[
        { key: '', href: '/', label: '全部', count: total },
        ...Object.entries(counts).map(([key, count]) => ({
          key,
          href: `/?category=${encodeURIComponent(key)}`,
          label: key,
          count,
        })),
      ]}
    />
  )
}
