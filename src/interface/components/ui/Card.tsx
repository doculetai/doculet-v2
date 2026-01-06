'use client'

/**
 * Card Component
 *
 * Compound component for content containers with optional header, footer, and hover effects.
 */

import { forwardRef, createContext, type ReactNode } from 'react'

import type { ComponentProps } from './types'

/**
 * Card context for compound components
 */
interface CardContextValue {
  hoverable?: boolean
}

const CardContext = createContext<CardContextValue>({})

/**
 * Card padding variants
 */
type CardPadding = 'none' | 'sm' | 'md' | 'lg'

const paddingClasses: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
}

/**
 * Card props
 */
export interface CardProps {
  /** Add hover effect */
  hoverable?: boolean
  /** Padding size */
  padding?: CardPadding
  /** Custom class */
  className?: string
  /** Child content */
  children?: ReactNode
}

/**
 * Card root component
 */
export const Card = forwardRef<HTMLDivElement, ComponentProps<'div', CardProps>>(
  function Card(
    { hoverable = false, padding = 'md', className = '', children, ...props },
    ref
  ) {
    const baseStyles = [
      'bg-surface rounded-lg border border-border-light',
      'shadow-card',
      hoverable && 'card-hover cursor-pointer',
      paddingClasses[padding],
      className,
    ]
      .filter(Boolean)
      .join(' ')

    return (
      <CardContext.Provider value={{ hoverable }}>
        <div ref={ref} className={baseStyles} {...props}>
          {children}
        </div>
      </CardContext.Provider>
    )
  }
)

/**
 * Card header props
 */
export interface CardHeaderProps {
  /** Header title */
  title?: string
  /** Header description */
  description?: string
  /** Action element (e.g., button) */
  action?: ReactNode
  /** Custom class */
  className?: string
  /** Child content */
  children?: ReactNode
}

/**
 * Card header component
 */
export function CardHeader({
  title,
  description,
  action,
  className = '',
  children,
}: CardHeaderProps) {
  return (
    <div
      className={[
        'flex items-start justify-between gap-4',
        'pb-4 mb-4 border-b border-border-light',
        '-mx-4 -mt-4 px-4 pt-4', // Extend to card edges
        'first:rounded-t-lg',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex-1 min-w-0">
        {title && <h3 className="text-heading-sm text-fg truncate">{title}</h3>}
        {description && (
          <p className="mt-1 text-body-sm text-fg-muted">{description}</p>
        )}
        {children}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  )
}

/**
 * Card content component
 */
export function CardContent({
  className = '',
  children,
}: {
  className?: string
  children?: ReactNode
}) {
  return <div className={className}>{children}</div>
}

/**
 * Card footer component
 */
export function CardFooter({
  className = '',
  children,
}: {
  className?: string
  children?: ReactNode
}) {
  return (
    <div
      className={[
        'flex items-center justify-end gap-3',
        'pt-4 mt-4 border-t border-border-light',
        '-mx-4 -mb-4 px-4 pb-4', // Extend to card edges
        'last:rounded-b-lg',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  )
}

/**
 * Stat card variant for dashboard metrics
 */
export interface StatCardProps {
  /** Metric label */
  label: string
  /** Metric value */
  value: string | number
  /** Optional change indicator */
  change?: {
    value: number
    type: 'increase' | 'decrease' | 'neutral'
  }
  /** Icon element */
  icon?: ReactNode
  /** Additional class */
  className?: string
}

export function StatCard({ label, value, change, icon, className = '' }: StatCardProps) {
  const changeColors = {
    increase: 'text-success',
    decrease: 'text-error',
    neutral: 'text-fg-muted',
  }

  const changeArrows = {
    increase: '↑',
    decrease: '↓',
    neutral: '→',
  }

  return (
    <Card className={className} hoverable>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-label-sm text-fg-muted">{label}</p>
          <p className="mt-1 text-heading-lg text-fg">{value}</p>
          {change && (
            <p className={`mt-1 text-body-xs ${changeColors[change.type]}`}>
              {changeArrows[change.type]} {Math.abs(change.value)}%
            </p>
          )}
        </div>
        {icon && (
          <div className="p-2 bg-surface-tertiary rounded-lg text-fg-muted">
            {icon}
          </div>
        )}
      </div>
    </Card>
  )
}

export default Card
