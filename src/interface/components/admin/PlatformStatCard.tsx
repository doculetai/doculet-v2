'use client'

/**
 * PlatformStatCard Component
 *
 * Large stat card with trend indicator for admin dashboard.
 * Shows key platform metrics with change percentage.
 */

import { type ReactNode } from 'react'

// ============================================================================
// Types
// ============================================================================

export interface PlatformStatCardProps {
  label: string
  value: string | number
  icon: ReactNode
  trend?: {
    value: number
    type: 'increase' | 'decrease' | 'neutral'
    period?: string
  }
  description?: string
  href?: string
  accentColor?: 'brand' | 'gold' | 'success' | 'warning' | 'error'
  className?: string
  style?: React.CSSProperties
}

// ============================================================================
// Accent Color Configuration
// ============================================================================

const accentColors = {
  brand: {
    bg: 'bg-brand-primary-subtle',
    text: 'text-brand',
    bar: 'from-brand to-brand/50',
  },
  gold: {
    bg: 'bg-brand-gold/10',
    text: 'text-brand-gold',
    bar: 'from-brand-gold to-brand-gold/50',
  },
  success: {
    bg: 'bg-success-bg',
    text: 'text-success',
    bar: 'from-success to-success/50',
  },
  warning: {
    bg: 'bg-warning-bg',
    text: 'text-warning',
    bar: 'from-warning to-warning/50',
  },
  error: {
    bg: 'bg-error-bg',
    text: 'text-error',
    bar: 'from-error to-error/50',
  },
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatValue(value: string | number): string {
  if (typeof value === 'string') return value

  // Format large numbers with abbreviations
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`
  }

  return new Intl.NumberFormat('en-NG').format(value)
}

// ============================================================================
// PlatformStatCard Component
// ============================================================================

export function PlatformStatCard({
  label,
  value,
  icon,
  trend,
  description,
  href,
  accentColor = 'brand',
  className = '',
  style,
}: PlatformStatCardProps) {
  const colors = accentColors[accentColor]

  const Wrapper = href ? 'a' : 'div'
  const wrapperProps = href ? { href } : {}

  return (
    <Wrapper
      {...wrapperProps}
      className={`
        relative overflow-hidden
        p-6
        bg-surface rounded-xl
        border border-border-light
        shadow-card
        transition-all duration-200 ease-smooth
        ${href ? 'cursor-pointer hover:shadow-card-hover hover:-translate-y-0.5' : ''}
        ${className}
      `}
      style={style}
    >
      {/* Header with icon */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="text-label-sm text-fg-muted">{label}</span>
          {description && (
            <p className="text-body-xs text-fg-disabled mt-0.5">{description}</p>
          )}
        </div>
        <span className={`p-3 rounded-xl ${colors.bg} ${colors.text}`}>
          {icon}
        </span>
      </div>

      {/* Value */}
      <div className="mb-3">
        <span className="text-display-lg text-fg font-semibold tabular-nums">
          {formatValue(value)}
        </span>
      </div>

      {/* Trend indicator */}
      {trend && (
        <div className="flex items-center gap-2">
          <TrendIndicator type={trend.type} value={trend.value} />
          {trend.period && (
            <span className="text-body-xs text-fg-muted">{trend.period}</span>
          )}
        </div>
      )}

      {/* Decorative accent bar */}
      <div
        className={`
          absolute bottom-0 left-0 right-0 h-1
          bg-gradient-to-r ${colors.bar}
        `}
      />
    </Wrapper>
  )
}

// ============================================================================
// Trend Indicator
// ============================================================================

interface TrendIndicatorProps {
  type: 'increase' | 'decrease' | 'neutral'
  value: number
}

function TrendIndicator({ type, value }: TrendIndicatorProps) {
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
        px-2 py-0.5 rounded-md
        text-label-sm font-medium
        ${className} ${bgClassName}
      `}
    >
      {icon}
      <span>{Math.abs(value)}%</span>
    </span>
  )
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

PlatformStatCard.displayName = 'PlatformStatCard'

export default PlatformStatCard
