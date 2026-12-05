import clsx from 'clsx'
import type { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react'

export function Card({
  title,
  action,
  children,
  className,
}: PropsWithChildren<{ title?: string; action?: ReactNode; className?: string }>) {
  return (
    <section className={clsx('card overflow-hidden', className)}>
      {(title || action) && (
        <div className="card-hd">
          {title ? <h3 className="m-0 text-sm font-semibold tracking-wide min-w-0 break-words">{title}</h3> : <span />}
          {action ? <div className="shrink-0 max-w-full">{action}</div> : null}
        </div>
      )}
      <div className="card-bd">{children}</div>
    </section>
  )
}


export function Button({
  variant = 'default',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'primary' | 'buy' | 'sell' | 'ghost'
}) {
  return (
    <button
      className={clsx(
        'btn',
        variant === 'primary' && 'btn-primary',
        variant === 'buy' && 'btn-buy',
        variant === 'sell' && 'btn-sell',
        variant === 'ghost' && 'btn-ghost',
        className,
      )}
      {...props}
    />
  )
}

export function Chip({
  children,
  tone = 'default',
  className,
}: PropsWithChildren<{ tone?: 'default' | 'ok' | 'danger' | 'accent'; className?: string }>) {
  return (
    <span
      className={clsx(
        'chip',
        tone === 'ok' && 'chip-ok',
        tone === 'danger' && 'chip-danger',
        tone === 'accent' && 'chip-accent',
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
}: {
  label: string
  value: ReactNode
  tone?: 'up' | 'down'
}) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide" style={{ color: 'var(--text-soft)' }}>
        {label}
      </div>
      <div className={clsx('mono text-sm font-semibold', tone === 'up' && 'up', tone === 'down' && 'down')}>
        {value}
      </div>
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { id: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div
      className="inline-flex rounded-xl p-1"
      style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className="rounded-lg px-3 py-1.5 text-xs font-semibold"
          style={{
            background: value === o.id ? 'var(--accent)' : 'transparent',
            color: value === o.id ? '#fff' : 'var(--text-muted)',
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
