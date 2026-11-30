import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type BadgeTone = 'ok' | 'warn' | 'info' | 'neutral'

type BadgeProps = {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return <span className={cn('badge', `badge--${tone}`, className)}>{children}</span>
}
