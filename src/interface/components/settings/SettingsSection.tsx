'use client'

/**
 * Settings Section Component
 *
 * Wrapper component for settings content sections with consistent styling.
 * Supports title, description, and optional footer content.
 */

import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface SettingsSectionProps {
  /** Section title */
  title?: string
  /** Section description */
  description?: string
  /** Section content */
  children: ReactNode
  /** Footer content (e.g., save buttons) */
  footer?: ReactNode
  /** Whether section has a danger/destructive intent */
  danger?: boolean
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Settings Section Component
// ============================================================================

export function SettingsSection({
  title,
  description,
  children,
  footer,
  danger = false,
  className,
}: SettingsSectionProps) {
  return (
    <section
      className={cn(
        'bg-surface rounded-xl border',
        danger ? 'border-error/30' : 'border-border-light',
        className
      )}
    >
      {/* Header */}
      {(title || description) && (
        <div className={cn(
          'px-6 py-5 border-b',
          danger ? 'border-error/30' : 'border-border-light'
        )}>
          {title && (
            <h2 className={cn(
              'text-heading-sm',
              danger ? 'text-error' : 'text-fg'
            )}>
              {title}
            </h2>
          )}
          {description && (
            <p className="text-body-sm text-fg-muted mt-1">
              {description}
            </p>
          )}
        </div>
      )}

      {/* Content */}
      <div className="px-6 py-5">
        {children}
      </div>

      {/* Footer */}
      {footer && (
        <div className={cn(
          'px-6 py-4 border-t bg-surface-tertiary/50 rounded-b-xl',
          danger ? 'border-error/30' : 'border-border-light'
        )}>
          {footer}
        </div>
      )}
    </section>
  )
}

SettingsSection.displayName = 'SettingsSection'

// ============================================================================
// Settings Field Component
// ============================================================================

export interface SettingsFieldProps {
  /** Field label */
  label: string
  /** Field description */
  description?: string
  /** Field content (input, toggle, etc.) */
  children: ReactNode
  /** Whether field is horizontal (label and content side by side) */
  horizontal?: boolean
  /** Additional CSS classes */
  className?: string
}

export function SettingsField({
  label,
  description,
  children,
  horizontal = false,
  className,
}: SettingsFieldProps) {
  if (horizontal) {
    return (
      <div className={cn('flex items-center justify-between gap-4', className)}>
        <div className="flex-1 min-w-0">
          <p className="text-body-sm text-fg font-medium">{label}</p>
          {description && (
            <p className="text-body-xs text-fg-muted mt-0.5">{description}</p>
          )}
        </div>
        <div className="flex-shrink-0">{children}</div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div>
        <p className="text-body-sm text-fg font-medium">{label}</p>
        {description && (
          <p className="text-body-xs text-fg-muted mt-0.5">{description}</p>
        )}
      </div>
      {children}
    </div>
  )
}

SettingsField.displayName = 'SettingsField'

export default SettingsSection
