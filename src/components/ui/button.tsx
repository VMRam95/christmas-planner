import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-christmas-green text-white shadow-[0_8px_18px_-10px_rgb(23_62_50/.7)] hover:bg-christmas-green-dark',
  secondary: 'bg-[var(--green-tint)] text-christmas-green-dark hover:bg-[#d6e5d9]',
  outline: 'border border-border bg-white text-christmas-green-dark hover:border-christmas-green/40 hover:bg-[var(--surface-2)]',
  ghost: 'text-christmas-green-dark hover:bg-[var(--green-tint)]',
  danger: 'bg-christmas-red text-white hover:bg-christmas-red-dark',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-4 text-sm',
  md: 'px-5 text-[0.95rem]',
  lg: 'px-6 min-h-13 text-base',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-full font-semibold min-h-11 cursor-pointer',
          'transition-[background-color,transform,box-shadow] duration-150 active:scale-[.97]',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && (
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
