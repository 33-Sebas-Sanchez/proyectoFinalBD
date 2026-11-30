import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type CardProps = {
  title?: ReactNode
  meta?: ReactNode
  children: ReactNode
  className?: string
  hero?: boolean
  footer?: ReactNode
}

export function Card({ title, meta, children, className, hero = false, footer }: CardProps) {
  return (
    <section className={cn('card', hero && 'card--hero', className)}>
      {(title || meta) && (
        <header className="card__header">
          {title && <h2 className="card__title">{title}</h2>}
          {meta && <span className="card__meta">{meta}</span>}
        </header>
      )}
      <div className="card__body">{children}</div>
      {footer && <footer className="card__footer">{footer}</footer>}
    </section>
  )
}
