'use client'

/**
 * Badge Component
 *
 * Status indicators and labels with semantic variants.
 * Features optional status dot with pulse animation for
 * drawing attention to active states.
 *
 * @example
 * <Badge variant="success">Verified</Badge>
 * <Badge variant="warning" dot pulse>Pending Review</Badge>
 * <Badge variant="info" size="sm">New</Badge>
 */

import type { HTMLAttributes, ReactNode, Ref } from 'react'

import { cn } from '@/lib/utils'
import type { Intent } from './types'

/**
 * Badge size type (subset of full Size scale)
 */
type BadgeSize = 'sm' | 'md'

/**
 * Size configurations
 */
const sizeStyles: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-label-xs',
  md: 'px-2.5 py-1 text-label-sm',
}

/**
 * Variant styles using design system tokens.
 * Each variant has a subtle background with contrasting text.
 */
const variantStyles: Record<Intent, string> = {
  primary: 'bg-brand/10 text-brand border-brand/20',
  secondary: 'bg-surface-tertiary text-fg-secondary border-border-light',
  success: 'bg-success-bg text-success border-success/20',
  warning: 'bg-warning-bg text-warning border-warning/20',
  danger: 'bg-error-bg text-error border-error/20',
  info: 'bg-info-bg text-info border-info/20',
  ghost: 'bg-transparent text-fg-muted border-border',
  brand: 'bg-brand text-white border-brand',
  outline: 'bg-transparent text-fg border-border',
}

/**
 * Dot colors for each variant - slightly brighter than text
 * for visual hierarchy
 */
const dotStyles: Record<Intent, string> = {
  primary: 'bg-brand',
  secondary: 'bg-fg-muted',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-error',
  info: 'bg-info',
  ghost: 'bg-fg-muted',
  brand: 'bg-white',
  outline: 'bg-fg',
}

/**
 * Badge component props
 */
export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'ref'> {
  /** Visual variant based on semantic intent */
  variant?: Intent
  /** Size variant */
  size?: BadgeSize
  /** Show status indicator dot */
  dot?: boolean
  /** Animate dot with pulse effect */
  pulse?: boolean
  /** Badge content */
  children: ReactNode
  /** Ref forwarding (React 19 pattern) */
  ref?: Ref<HTMLSpanElement>
}

/**
 * Badge component with refined styling
 */
export function Badge({
  className,
  variant = 'secondary',
  size = 'md',
  dot = false,
  pulse = false,
  children,
  ref,
  ...props
}: BadgeProps) {
  return (
    <span
      ref={ref}
      className={cn(
        // Base styles
        'inline-flex items-center gap-1.5',
        'font-medium rounded-full',
        'border',

        // Transition for hover states
        'transition-colors duration-150',

        // Variant and size
        variantStyles[variant],
        sizeStyles[size],

        className
      )}
      {...props}
    >
      {/* Status dot */}
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full flex-shrink-0',
            dotStyles[variant],
            pulse && 'animate-pulse'
          )}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}

Badge.displayName = 'Badge'

export default Badge
