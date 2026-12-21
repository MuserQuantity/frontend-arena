import { pad2 } from '@/lib/format'

export function taskAnchorId(index: number) {
  return `task-${pad2(index + 1)}`
}

export function TaskIndex({ items }: { items: { id: number; title: string }[] }) {
  if (items.length < 2) return null
  return (
    <nav aria-label="提示词目录" className="border-b border-border py-6">
      <div className="eyebrow mb-4">目录 · Index</div>
      <ol className="grid grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.id}>
            <a href={`#${taskAnchorId(i)}`} className="group flex items-baseline gap-2.5 py-0.5">
              <span className="tnum shrink-0 font-mono text-[11px] leading-none text-text-dim transition-colors group-hover:text-text">
                {pad2(i + 1)}
              </span>
              <span className="truncate text-[12.5px] leading-snug text-text-muted transition-colors group-hover:text-text">
                {item.title}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
