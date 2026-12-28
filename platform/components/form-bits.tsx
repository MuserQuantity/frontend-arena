import { CircleAlert, LoaderCircle, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { T } from '@/components/i18n/provider'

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
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <label htmlFor={htmlFor} className="w-fit text-[13px] font-medium text-text">
        {label}
      </label>
      {children}
      {hint && <p className="text-[12px] leading-relaxed text-text-dim">{hint}</p>}
    </div>
  )
}

/** Dropdown for a form field. Submits the chosen option's value under `name`. */
export function SelectInput({
  id,
  name,
  options,
  defaultValue,
  placeholder,
  required,
}: {
  id: string
  name: string
  options: { value: string; label: React.ReactNode }[]
  defaultValue?: string
  placeholder?: string
  required?: boolean
}) {
  return (
    // A refresh after saving can change the default, which Base UI allows only on a new Select.
    <Select key={defaultValue} name={name} items={options} defaultValue={defaultValue ?? null} required={required}>
      <SelectTrigger id={id}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function CheckboxRow({
  label,
  description,
  disabled,
  ...input
}: {
  name: string
  label: string
  description?: string
  defaultChecked?: boolean
  checked?: boolean
  onChange?: React.ChangeEventHandler<HTMLInputElement>
  disabled?: boolean
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface/70 px-4 py-3.5 transition-colors duration-200 hover:border-border-strong has-checked:border-brand/40 has-checked:bg-brand/6',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <input type="checkbox" {...input} disabled={disabled} className="checkbox mt-px" />
      <span className="flex flex-col gap-1">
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
  return <button className={cn('btn', `btn-${variant}`, className)} {...props} />
}

/** Small switch between a few views of the same thing. */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  iconsOnPhone,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; icon?: LucideIcon }[]
  /** Hides the text on narrow screens. */
  iconsOnPhone?: boolean
}) {
  return (
    <div role="group" aria-label={label} className="tab-strip">
      {options.map(({ value: key, label: text, icon: Icon }) => (
        <button key={key} type="button" title={text} aria-pressed={key === value} onClick={() => onChange(key)}>
          {Icon && <Icon />}
          <span className={cn(iconsOnPhone && 'max-sm:sr-only')}>{text}</span>
        </button>
      ))}
    </div>
  )
}

/** Says what went wrong, next to the thing that failed. */
export function ErrorNote({ className, children, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      className={cn(
        'flex gap-2.5 rounded-xl bg-destructive/9 px-3.5 py-3 text-[13px] leading-relaxed text-destructive',
        className,
      )}
      {...props}
    >
      <CircleAlert className="mt-[2.5px] size-4 shrink-0" strokeWidth={1.8} />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  )
}

/** Cancel and submit for a dialog that holds a form. */
export function DialogActions({
  pending,
  label,
  pendingLabel,
  onCancel,
}: {
  pending: boolean
  label: string
  pendingLabel: string
  onCancel: () => void
}) {
  return (
    <DialogFooter>
      <LedgerButton type="button" onClick={onCancel}>
        <T id="取消" />
      </LedgerButton>
      <LedgerButton type="submit" variant="solid" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />}
        {pending ? pendingLabel : label}
      </LedgerButton>
    </DialogFooter>
  )
}
