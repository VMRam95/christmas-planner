import { cn } from '@/lib/utils'

import type { HTMLAttributes, ReactNode } from 'react'

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
}

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'surface overflow-hidden',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

type CardHeaderProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
}

export function CardHeader({ className, children, ...props }: CardHeaderProps) {
  return (
    <div
      className={cn('px-5 pt-5 pb-2', className)}
      {...props}
    >
      {children}
    </div>
  )
}

type CardTitleProps = HTMLAttributes<HTMLHeadingElement> & {
  children: ReactNode
}

export function CardTitle({ className, children, ...props }: CardTitleProps) {
  return (
    <h3
      className={cn('text-lg font-bold text-christmas-green-dark tracking-[-0.01em]', className)}
      {...props}
    >
      {children}
    </h3>
  )
}

type CardContentProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
}

export function CardContent({ className, children, ...props }: CardContentProps) {
  return (
    <div className={cn('px-5 pb-5 pt-2', className)} {...props}>
      {children}
    </div>
  )
}

type CardFooterProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
}

export function CardFooter({ className, children, ...props }: CardFooterProps) {
  return (
    <div
      className={cn('px-5 py-4 border-t border-border bg-[var(--surface-2)]', className)}
      {...props}
    >
      {children}
    </div>
  )
}
