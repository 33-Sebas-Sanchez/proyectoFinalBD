import type { ReactNode } from 'react'

type EmptyStateProps = {
  title: string
  message: string
  action?: ReactNode
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="empty">
      <span className="display" aria-hidden="true">
        [ · _ · ]
      </span>
      <span className="empty__title">{title}</span>
      <p className="empty__text">{message}</p>
      {action}
    </div>
  )
}
