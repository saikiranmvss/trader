import clsx from 'clsx'
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import type { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react'

export function Card({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: PropsWithChildren<{
  title?: string
  subtitle?: string
  action?: ReactNode
  className?: string
  bodyClassName?: string
}>) {
  return (
    <section className={clsx('card overflow-hidden', className)}>
      {(title || action) && (
        <div className="card-hd">
          <div className="min-w-0">
            {title ? <h3 className="break-words">{title}</h3> : null}
            {subtitle ? (
              <p className="ty-footnote mt-0.5" style={{ color: 'var(--text-soft)' }}>
                {subtitle}
              </p>
            ) : null}
          </div>
          {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
        </div>
      )}
      <div className={clsx('card-bd', bodyClassName)}>{children}</div>
    </section>
  )
}

export function Button({
  variant = 'default',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'primary' | 'buy' | 'sell' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}) {
  return (
    <button
      type={type}
      className={clsx(
        'btn',
        size === 'sm' && 'btn-sm',
        size === 'lg' && 'btn-lg',
        variant === 'primary' && 'btn-primary',
        variant === 'buy' && 'btn-buy',
        variant === 'sell' && 'btn-sell',
        variant === 'ghost' && 'btn-ghost',
        variant === 'danger' && 'btn-danger-text',
        className,
      )}
      {...props}
    />
  )
}

type ChipTone = 'default' | 'ok' | 'danger' | 'accent' | 'buy' | 'sell' | 'warn'

export function Chip({
  children,
  tone = 'default',
  className,
}: PropsWithChildren<{ tone?: ChipTone; className?: string }>) {
  return (
    <span
      className={clsx(
        'chip whitespace-nowrap',
        (tone === 'ok' || tone === 'buy') && 'chip-ok',
        (tone === 'danger' || tone === 'sell') && 'chip-danger',
        tone === 'accent' && 'chip-accent',
        tone === 'warn' && 'chip-warn',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Stat({
  label,
  value,
  tone,
  foot,
}: {
  label: string
  value: ReactNode
  tone?: 'up' | 'down'
  foot?: ReactNode
}) {
  return (
    <div className="min-w-0">
      <div className="stat-label">{label}</div>
      <div className={clsx('stat-value truncate', tone === 'up' && 'up', tone === 'down' && 'down')}>
        {value}
      </div>
      {foot ? <div className="stat-foot">{foot}</div> : null}
    </div>
  )
}

export function StatCard(props: Parameters<typeof Stat>[0]) {
  return (
    <div className="card p-4 md:p-5">
      <Stat {...props} />
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  full,
}: {
  value: T
  options: { id: T; label: string }[]
  onChange: (v: T) => void
  full?: boolean
}) {
  return (
    <div
      role="tablist"
      className={clsx('rounded-full p-[3px]', full ? 'flex w-full' : 'inline-flex')}
      style={{ background: 'var(--surface-2)' }}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={clsx(
            'whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition',
            full && 'flex-1',
          )}
          style={{
            background: value === o.id ? 'var(--surface)' : 'transparent',
            color: value === o.id ? 'var(--text)' : 'var(--text-muted)',
            boxShadow: value === o.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 pt-1">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function Notice({
  tone = 'info',
  title,
  children,
  action,
}: PropsWithChildren<{
  tone?: 'info' | 'warn' | 'danger' | 'ok'
  title?: string
  action?: ReactNode
}>) {
  const Icon =
    tone === 'warn' ? AlertTriangle : tone === 'danger' ? XCircle : tone === 'ok' ? CheckCircle2 : Info
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={clsx(
        'notice',
        tone === 'warn' && 'notice-warn',
        tone === 'danger' && 'notice-danger',
        tone === 'ok' && 'notice-ok',
      )}
    >
      <Icon size={18} className="notice-icon" />
      <div className="min-w-0 flex-1">
        {title ? <div className="font-semibold">{title}</div> : null}
        {children ? (
          <div style={{ color: title ? 'var(--text-muted)' : 'var(--text)' }}>{children}</div>
        ) : null}
      </div>
      {action ? <div className="shrink-0 self-center">{action}</div> : null}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div className="ty-headline">{title}</div>
      {description ? (
        <p className="ty-subhead mt-1.5 max-w-sm" style={{ color: 'var(--text-muted)' }}>
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
}: PropsWithChildren<{ label: string; hint?: string; className?: string }>) {
  return (
    <label className={clsx('block min-w-0', className)}>
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="switch"
      onClick={() => onChange(!checked)}
    />
  )
}

export function ListRow({
  label,
  description,
  children,
}: PropsWithChildren<{ label: string; description?: string }>) {
  return (
    <div className="list-row">
      <div className="min-w-0">
        <div className="list-row-label">{label}</div>
        {description ? <div className="list-row-desc">{description}</div> : null}
      </div>
      <div className="list-row-value shrink-0">{children}</div>
    </div>
  )
}

export function Change({ value, pctValue }: { value?: number; pctValue: number }) {
  const tone = pctValue > 0 ? 'up' : pctValue < 0 ? 'down' : ''
  const sign = pctValue > 0 ? '+' : pctValue < 0 ? '−' : ''
  return (
    <span className={clsx('mono whitespace-nowrap', tone)}>
      {value !== undefined
        ? `${sign}${Math.abs(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} `
        : ''}
      ({sign}
      {Math.abs(pctValue).toFixed(2)}%)
    </span>
  )
}
