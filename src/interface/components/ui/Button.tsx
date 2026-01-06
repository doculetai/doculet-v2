'use client'

/**
 * Button Component
 *
 * Primary interactive element with multiple variants and sizes.
 * Supports loading states, icons, and polymorphic rendering.
 */

import { forwardRef, type ElementType, type ReactNode } from 'react'

import type { ComponentProps, Intent, Size, LoadingProps, IconProps } from './types'
import { buttonVariants } from './button-variants'

/**
 * Re-export buttonVariants for convenience
 */
export { buttonVariants }

/**
 * Button props
 */
export interface ButtonProps extends LoadingProps, IconProps {
  /** Visual variant */
  variant?: Intent
  /** Size variant */
  size?: Size
  /** Full width button */
  fullWidth?: boolean
  /** Render as different element (e.g., 'a' for links) */
  as?: ElementType
  /** Child content */
  children?: ReactNode
}

/**
 * Loading spinner component
 */
function LoadingSpinner({ className, brandColor }: { className?: string; brandColor?: string }) {
  const spinnerStyle = brandColor ? { color: brandColor } : undefined
  return (
    <svg
      className={`animate-spin ${className ?? 'h-4 w-4'}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      style={spinnerStyle}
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
  )
}

/**
 * Button component
 */
export const Button = forwardRef<
  HTMLButtonElement,
  ComponentProps<'button', ButtonProps>
>(function Button(
  {
    as: Component = 'button',
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    loading = false,
    loadingText,
    startIcon,
    endIcon,
    iconOnly = false,
    disabled,
    className = '',
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading

  const combinedClassName = buttonVariants({
    variant,
    size,
    fullWidth,
    iconOnly,
    className,
  })

  return (
    <Component
      ref={ref}
      className={combinedClassName}
      disabled={isDisabled}
      {...props}
    >
      {loading && <LoadingSpinner />}
      {!loading && startIcon}
      {!iconOnly && (loading && loadingText ? loadingText : children)}
      {!loading && endIcon}
    </Component>
  )
})


