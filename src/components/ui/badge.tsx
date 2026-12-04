import { cn } from '@/lib/utils'

import type { HTMLAttributes, ReactNode } from 'react'

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info'

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant
  children: ReactNode
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'chip-muted',
  success: 'chip-green',
  warning: 'chip-gold',
  error: 'chip-red',
  info: 'chip-green',
}

export function Badge({
  className,
  variant = 'default',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'chip',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
