import { cn } from '../../lib/cn'

export type StatTone = 'primary' | 'accent' | 'border'

type StatCardProps = {
  label: string
  value: string
  hint?: string
  tone?: StatTone
}

export function StatCard({ label, value, hint, tone = 'primary' }: StatCardProps) {
  return (
    <article className={cn('stat', `stat--${tone}`)}>
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      {hint && <span className="stat__hint">{hint}</span>}
    </article>
  )
}
