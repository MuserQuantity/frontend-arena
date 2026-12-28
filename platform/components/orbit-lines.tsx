import { cn } from '@/lib/utils'

const ARCS = [
  { r: 38, spark: '50%' },
  { r: 62, spark: '34%' },
  { r: 86, spark: '43%' },
]

/**
 * Concentric orbit arcs for the top right corner of a header or panel. Decorative.
 * Anchor it there with `absolute top-0 right-0` and size it with a width.
 */
export function OrbitLines({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn('orbit-lines', className)}>
      {ARCS.map(({ r, spark }, i) => {
        const d = `M${100 - r} 0A${r} ${r} 0 0 0 100 ${r}`
        return (
          <g key={r} style={{ '--i': i } as React.CSSProperties}>
            <path d={d} pathLength={1} vectorEffect="non-scaling-stroke" />
            <circle r="1.1" className="spark" style={{ offsetPath: `path('${d}')`, offsetDistance: spark }} />
          </g>
        )
      })}
    </svg>
  )
}

/** Two rings around an icon tile, one carrying a slow spark. Wraps the tile. */
export function OrbitHalo({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('relative grid place-items-center', className)}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true" className="orbit-halo absolute -z-10 size-[132px] max-w-none">
        <circle r="30" vectorEffect="non-scaling-stroke" />
        <circle r="46" vectorEffect="non-scaling-stroke" className="outer" />
        <circle r="1.6" className="spark" />
      </svg>
      {children}
    </span>
  )
}
