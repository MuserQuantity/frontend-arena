import { useId } from 'react'
import type { LucideIcon } from 'lucide-react'
import { COLOR_ICONS, MODEL_ICONS, effortBadge } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { OrbitLines } from '@/components/orbit-lines'

type IconModel = { name: string; icon: string; color: string }

export function ModelIcon({ model, size = 16, className }: { model: IconModel; size?: number; className?: string }) {
  if ((MODEL_ICONS as readonly string[]).includes(model.icon)) {
    const url = `/model-icons/${model.icon}.svg`
    if (COLOR_ICONS.includes(model.icon)) {
      return (
        <img
          src={url}
          alt=""
          aria-hidden="true"
          width={size}
          height={size}
          className={cn('inline-block shrink-0 object-contain', className)}
          style={{ width: size, height: size }}
        />
      )
    }
    return (
      <span
        aria-hidden="true"
        className={cn('inline-block shrink-0 bg-current', className)}
        style={{
          width: size,
          height: size,
          WebkitMaskImage: `url('${url}')`,
          maskImage: `url('${url}')`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
        }}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center justify-center font-mono font-semibold leading-none', className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.72), color: model.color }}
    >
      {model.name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

/** Reasoning effort next to a model name. Nothing for the model's default. */
export function EffortBadge({ effort }: { effort: string }) {
  const label = effortBadge(effort)
  if (!label) return null
  return (
    <span className="shrink-0 rounded-[5px] bg-surface-strong px-1.5 py-[3px] font-mono text-[10.5px] leading-none text-text-muted">
      {label}
    </span>
  )
}

/** Model-tinted wireframe placeholder from frontend-arena. */
export function PlaceholderThumb({ color, className }: { color?: string; className?: string }) {
  const c = color || 'var(--border-strong)'
  const gridId = useId()
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <rect width="320" height="200" fill="var(--surface)" />
      <defs>
        <pattern id={gridId} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="var(--surface-hover)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="320" height="200" fill={`url(#${gridId})`} />
      <rect x="24" y="26" width="272" height="20" fill="var(--surface-strong)" />
      <rect x="224" y="26" width="72" height="20" fill={c} stroke="var(--border-strong)" strokeWidth="0.5" />
      <rect x="24" y="60" width="180" height="10" fill="var(--border-strong)" />
      <rect x="24" y="78" width="220" height="8" fill="var(--border)" />
      <rect x="24" y="92" width="200" height="8" fill="var(--border)" />
      <rect x="24" y="120" width="80" height="46" fill="var(--surface-strong)" stroke="var(--border)" />
      <rect x="112" y="120" width="80" height="46" fill="var(--surface-strong)" stroke="var(--border)" />
      <rect x="200" y="120" width="80" height="46" fill={c} opacity="0.12" />
      <rect x="200" y="120" width="80" height="46" fill="none" stroke={c} opacity="0.7" />
    </svg>
  )
}

const SPINNER_TRACK = 'M20 0A20 7 0 1 1 -20 0A20 7 0 1 1 20 0'

/** The hero's globe in miniature: two sparks circling on tilted orbits. */
export function OrbitSpinner({ label = '加载中' }: { label?: string }) {
  return (
    <svg viewBox="-24 -24 48 48" role="status" aria-label={label} className="orbit-spinner size-14 fill-none">
      <circle r="4.5" fill="currentColor" />
      {[-24, 38].map((tilt, i) => (
        <g key={tilt} transform={`rotate(${tilt})`}>
          <path d={SPINNER_TRACK} stroke="currentColor" className="opacity-25" />
          <circle
            r="2"
            className="spark"
            style={{ offsetPath: `path('${SPINNER_TRACK}')`, animationDelay: `${i * -0.6}s` }}
          />
        </g>
      ))}
    </svg>
  )
}

/** A number that counts up once when the page opens. */
export function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="tnum font-mono text-[24px] font-medium leading-none tracking-[-0.03em] text-text">
        <span className="sr-only">{value}</span>
        <span aria-hidden="true" className="count-up" style={{ '--count': value } as React.CSSProperties} />
      </span>
      <span className="eyebrow">{label}</span>
    </div>
  )
}

const TONE = {
  neutral: 'text-text-dim',
  pending: 'text-brand',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
}

export type Tone = keyof typeof TONE

export function StatusPill({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span data-live={tone === 'pending' || undefined} className={cn('status-pill', TONE[tone], className)}>
      {children}
    </span>
  )
}

/** Thin bar filled to `share`, from 0 to 1. */
export function Meter({ share, tone, className }: { share: number; tone: Tone; className?: string }) {
  return (
    <span className={cn('block h-1.5 w-full overflow-hidden rounded-full bg-surface-hover', TONE[tone], className)}>
      <span
        className="block h-full rounded-full bg-current transition-[width,background-color] duration-500 ease-glide"
        style={{ width: `${Math.min(share, 1) * 100}%` }}
      />
    </span>
  )
}

export function platformTone(status: string): Tone {
  if (status === 'approved') return 'success'
  if (status === 'pending') return 'pending'
  if (status === 'rejected') return 'danger'
  return 'neutral'
}

export function reviewTone(status: string): Tone {
  if (status === 'approved') return 'success'
  if (status === 'rejected') return 'danger'
  if (status === 'needs_human') return 'warning'
  if (status === 'queued' || status === 'ai_reviewing') return 'pending'
  return 'neutral'
}

export function verdictTone(verdict: string): Tone {
  if (verdict === 'approve') return 'success'
  return verdict === 'reject' ? 'danger' : 'warning'
}

export function PageIntro({
  title,
  description,
  children,
}: {
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className="relative isolate flex flex-col gap-6 pb-8 pt-12 sm:pt-16 lg:flex-row lg:items-end lg:justify-between">
      <OrbitLines fade line={0.4} className="absolute -top-20 right-0 -z-10 w-[min(680px,100%)] opacity-60 max-sm:-right-20" />
      <div className="flex animate-rise flex-col gap-3">
        <h1 className="text-balance text-[clamp(28px,4vw,42px)] font-semibold leading-[1.12] tracking-[-0.025em] text-text">
          {title}
        </h1>
        {description && (
          <p className="max-w-[62ch] text-pretty text-[14.5px] leading-relaxed text-text-muted">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex shrink-0 animate-rise flex-wrap items-center gap-2 [animation-delay:80ms]">{children}</div>
      )}
    </section>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="relative isolate mt-6 flex flex-col items-center overflow-hidden rounded-2xl border border-dashed border-border-strong bg-panel/50 px-6 py-20 text-center">
      <OrbitLines className="absolute left-1/2 top-1/2 -z-10 w-[460px] -translate-x-1/2 -translate-y-[62%] opacity-70" />
      <span className="tile size-12 rounded-2xl">
        <Icon className="size-5" strokeWidth={1.7} />
      </span>
      <p className="mt-5 text-[15px] font-medium text-text">{title}</p>
      <p className="mt-1.5 max-w-[52ch] text-pretty text-[13px] leading-relaxed text-text-muted">{children}</p>
    </div>
  )
}
