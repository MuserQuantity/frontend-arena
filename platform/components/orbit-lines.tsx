import { useId } from 'react'
import { cn } from '@/lib/utils'

const TRACKS = [
  { rx: 122, ry: 27, tilt: -21, spark: '30%' },
  { rx: 92, ry: 36, tilt: 19, spark: '97%' },
]

/** The hero's orbits as quiet line art. Decorative; size and color it with `className`. */
export function OrbitLines({
  className,
  fade,
  line = 0.7,
}: {
  className?: string
  /** Thins the lines out toward the left, where text usually sits. */
  fade?: boolean
  /** Line width in a drawing 260 units wide. Lower it when the drawing is large. */
  line?: number
}) {
  const id = useId()
  return (
    <svg viewBox="-130 -65 260 130" aria-hidden="true" className={cn('orbit-lines', className)}>
      {fade && (
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="-100" x2="50">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      )}
      <circle r="30" className="opacity-10" />
      {TRACKS.map(({ rx, ry, tilt, spark }) => {
        const d = `M${rx} 0A${rx} ${ry} 0 1 1 ${-rx} 0A${rx} ${ry} 0 1 1 ${rx} 0`
        return (
          <g key={tilt} transform={`rotate(${tilt})`}>
            <path d={d} pathLength={1} strokeWidth={line} stroke={fade ? `url(#${id})` : 'currentColor'} className="opacity-45" />
            <circle r="1.5" className="spark" style={{ offsetPath: `path('${d}')`, offsetDistance: spark }} />
          </g>
        )
      })}
    </svg>
  )
}
