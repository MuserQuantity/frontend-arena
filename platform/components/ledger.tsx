import { useId } from 'react'
import { COLOR_ICONS, MODEL_ICONS } from '@/lib/constants'
import { cn } from '@/lib/utils'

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

/** Model-tinted wireframe placeholder from frontend-arena. */
export function PlaceholderThumb({ color, label, className }: { color?: string; label?: string; className?: string }) {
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
      <rect x="24" y="26" width="72" height="20" fill={c} stroke="var(--border-strong)" strokeWidth="0.5" />
      <rect x="24" y="60" width="180" height="10" fill="var(--border-strong)" />
      <rect x="24" y="78" width="220" height="8" fill="var(--border)" />
      <rect x="24" y="92" width="200" height="8" fill="var(--border)" />
      <rect x="24" y="120" width="80" height="46" fill="var(--surface-strong)" stroke="var(--border)" />
      <rect x="112" y="120" width="80" height="46" fill="var(--surface-strong)" stroke="var(--border)" />
      <rect x="200" y="120" width="80" height="46" fill={c} opacity="0.12" />
      <rect x="200" y="120" width="80" height="46" fill="none" stroke={c} opacity="0.7" />
      {label && (
        <text x="24" y="188" fontFamily="var(--font-mono)" fontSize="9" fill="var(--text-dim)">
          {label}
        </text>
      )}
    </svg>
  )
}

export function RingSpinner({ label = '加载中' }: { label?: string }) {
  return (
    <svg className="ring-spinner relative" viewBox="0 0 36 36" role="status" aria-label={label}>
      <circle className="ring-bg" cx="18" cy="18" r="15" />
      <circle className="ring-fg" cx="18" cy="18" r="15" />
    </svg>
  )
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="tnum font-mono text-[19px] font-medium leading-none text-text">{value}</span>
      <span className="eyebrow">{label}</span>
    </div>
  )
}

const TONE: Record<string, string> = {
  neutral: 'text-text-dim before:bg-text-dim',
  pending: 'text-brand before:bg-brand',
  success: 'text-success before:bg-success',
  warning: 'text-warning before:bg-warning',
  danger: 'text-destructive before:bg-destructive',
}

export type Tone = keyof typeof TONE

export function StatusPill({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border border-border bg-bg px-1.5 py-0.5 font-mono text-[10.5px] uppercase leading-none tracking-[0.08em] before:h-1.5 before:w-1.5 before:content-['']",
        TONE[tone],
        className,
      )}
    >
      {children}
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

export function PageIntro({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-6 border-b border-border pb-8 pt-10 sm:flex-row sm:items-end sm:justify-between sm:pt-12">
      <div className="flex flex-col gap-3">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="text-balance text-[clamp(26px,4vw,40px)] font-semibold leading-[1.1] tracking-[-0.02em] text-text">
          {title}
        </h1>
        {description && (
          <p className="max-w-[62ch] text-pretty text-[14.5px] leading-relaxed text-text-muted">{description}</p>
        )}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>}
    </section>
  )
}
