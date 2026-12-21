import { cn } from '@/lib/utils'

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="eyebrow text-text-muted">
        {label}
      </label>
      {children}
      {hint && <p className="text-[12px] leading-relaxed text-text-dim">{hint}</p>}
    </div>
  )
}

export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-9 w-full border border-input bg-bg px-2.5 text-[13.5px] text-text outline-none transition-colors focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/30 disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export function CheckboxRow({
  name,
  label,
  description,
  defaultChecked,
  disabled,
}: {
  name: string
  label: string
  description?: string
  defaultChecked?: boolean
  disabled?: boolean
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 border border-border bg-surface px-3 py-2.5',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        disabled={disabled}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]"
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-[13px] font-medium text-text">{label}</span>
        {description && <span className="text-[12px] leading-relaxed text-text-dim">{description}</span>}
      </span>
    </label>
  )
}

export function LedgerButton({
  variant = 'outline',
  className,
  ...props
}: React.ComponentProps<'button'> & { variant?: 'solid' | 'outline' | 'ghost' | 'danger' }) {
  return (
    <button
      className={cn(
        'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[12.5px] font-medium transition-[opacity,color,border-color,background-color] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:h-3.5 [&_svg]:w-3.5',
        variant === 'solid' && 'bg-text text-bg hover:opacity-85',
        variant === 'outline' && 'border border-border text-text-muted hover:border-border-strong hover:text-text',
        variant === 'ghost' && 'text-text-dim hover:bg-surface-strong hover:text-text',
        variant === 'danger' && 'border border-border text-destructive hover:border-destructive',
        className,
      )}
      {...props}
    />
  )
}
