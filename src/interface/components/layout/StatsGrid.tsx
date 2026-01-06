'use client'

/**
 * StatsGrid Component
 *
 * Dashboard hero section with key metrics.
 * Responsive grid layout with animated stat cards.
 */

import { type ReactNode } from 'react'

// ============================================================================
// Types
// ============================================================================

export interface StatItem {
  label: string
  value: string | number
  change?: {
    value: number
    type: 'increase' | 'decrease' | 'neutral'
    period?: string
  }
  icon?: ReactNode
  href?: string
  loading?: boolean
}

export interface StatsGridProps {
  stats: StatItem[]
  columns?: 2 | 3 | 4
  className?: string
}

// ============================================================================
// StatsGrid Component
// ============================================================================

export function StatsGrid({ stats, columns = 4, className = '' }: StatsGridProps) {
  const gridCols = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  }

  return (
    <div className={`grid ${gridCols[columns]} gap-4 ${className}`}>
      {stats.map((stat, index) => (
        <StatCard key={stat.label} stat={stat} index={index} />
      ))}
    </div>
  )
}

// ============================================================================
// StatCard Component
// ============================================================================

interface StatCardProps {
  stat: StatItem
  index: number
}

function StatCard({ stat, index }: StatCardProps) {
  const Wrapper = stat.href ? 'a' : 'div'
  const wrapperProps = stat.href ? { href: stat.href } : {}

  return (
    <Wrapper
      {...wrapperProps}
      className={`
        relative overflow-hidden
        p-5
        bg-surface rounded-xl
        border border-border-light
        shadow-card
        transition-all duration-200 ease-smooth
        ${stat.href ? 'cursor-pointer hover:shadow-card-hover hover:-translate-y-0.5' : ''}
        animate-fade-up
      `}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Loading state */}
      {stat.loading ? (
        <div className="space-y-3">
          <div className="h-4 w-24 bg-surface-tertiary rounded animate-skeleton" />
          <div className="h-8 w-32 bg-surface-tertiary rounded animate-skeleton" />
          <div className="h-3 w-20 bg-surface-tertiary rounded animate-skeleton" />
        </div>
      ) : (
        <>
          {/* Header with icon */}
          <div className="flex items-start justify-between mb-3">
            <span className="text-label-sm text-fg-muted">{stat.label}</span>
            {stat.icon && (
              <span className="p-2 rounded-lg bg-brand-primary-subtle text-brand">
                {stat.icon}
              </span>
            )}
          </div>

          {/* Value */}
          <div className="mb-2">
            <span className="text-display-md text-fg font-semibold tabular-nums">
              {formatValue(stat.value)}
            </span>
          </div>

          {/* Change indicator */}
          {stat.change && (
            <div className="flex items-center gap-1.5">
              <ChangeIndicator type={stat.change.type} value={stat.change.value} />
              {stat.change.period && (
                <span className="text-body-xs text-fg-muted">
                  {stat.change.period}
                </span>
              )}
            </div>
          )}

          {/* Decorative gradient accent */}
          <div
            className="
              absolute bottom-0 left-0 right-0 h-1
              bg-gradient-to-r from-brand via-brand-gold to-brand
              opacity-0 transition-opacity duration-200
              group-hover:opacity-100
            "
            style={{ opacity: stat.href ? undefined : 0 }}
          />
        </>
      )}
    </Wrapper>
  )
}

// ============================================================================
// Change Indicator
// ============================================================================

interface ChangeIndicatorProps {
  type: 'increase' | 'decrease' | 'neutral'
  value: number
}

function ChangeIndicator({ type, value }: ChangeIndicatorProps) {
  const config = {
    increase: {
      icon: <ArrowUpIcon className="w-3 h-3" />,
      className: 'text-success',
      bgClassName: 'bg-success-bg',
    },
    decrease: {
      icon: <ArrowDownIcon className="w-3 h-3" />,
      className: 'text-error',
      bgClassName: 'bg-error-bg',
    },
    neutral: {
      icon: <ArrowRightIcon className="w-3 h-3" />,
      className: 'text-fg-muted',
      bgClassName: 'bg-surface-tertiary',
    },
  }

  const { icon, className, bgClassName } = config[type]

  return (
    <span
      className={`
        inline-flex items-center gap-0.5
        px-1.5 py-0.5 rounded-md
        text-label-xs font-medium
        ${className} ${bgClassName}
      `}
    >
      {icon}
      <span>{Math.abs(value)}%</span>
    </span>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatValue(value: string | number): string {
  if (typeof value === 'string') return value

  // Format large numbers with commas
  return new Intl.NumberFormat('en-NG').format(value)
}

// ============================================================================
// Icons
// ============================================================================

function ArrowUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
    </svg>
  )
}

function ArrowDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 4.5l15 15m0 0V8.25m0 11.25H8.25" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  )
}

export default StatsGrid
