/**
 * Error State Component
 *
 * Reusable error display component for consistent error states.
 */

import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/lib/utils'

export interface ErrorStateProps {
  /** Error title */
  title?: string
  /** Error message/description */
  message?: string
  /** Error object (will extract message) */
  error?: Error | { message?: string } | null
  /** Retry callback */
  onRetry?: () => void
  /** Custom className */
  className?: string
  /** Show full page error state */
  fullPage?: boolean
  /** Custom action button */
  action?: {
    label: string
    onClick: () => void
  }
}

/**
 * ErrorState Component
 *
 * Displays error messages with optional retry action.
 */
export function ErrorState({
  title = 'Something went wrong',
  message,
  error,
  onRetry,
  className = '',
  fullPage = false,
  action,
}: ErrorStateProps) {
  const errorMessage = message || error?.message || 'An unexpected error occurred. Please try again.'

  const content = (
    <div className={cn('text-center', className)}>
      <div className="flex justify-center mb-4">
        <div className="w-16 h-16 rounded-full bg-status-error-subtle flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-status-error" />
        </div>
      </div>
      <h3 className="text-heading-md font-semibold text-fg mb-2">{title}</h3>
      <p className="text-body-sm text-fg-muted mb-6 max-w-md mx-auto">{errorMessage}</p>
      {(onRetry || action) && (
        <div className="flex items-center justify-center gap-3">
          {onRetry && (
            <Button variant="primary" onClick={onRetry} className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
          )}
          {action && (
            <Button variant="outline" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )

  if (fullPage) {
    return (
      <div className="flex items-center justify-center min-h-[400px] px-4">
        {content}
      </div>
    )
  }

  return content
}

/**
 * Inline Error State
 *
 * Compact error display for inline use.
 */
export function InlineErrorState({
  message,
  error,
  className = '',
}: {
  message?: string
  error?: Error | { message?: string } | null
  className?: string
}) {
  const errorMessage = message || error?.message || 'An error occurred'

  return (
    <div className={cn('flex items-center gap-2 text-status-error', className)}>
      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
      <p className="text-body-sm">{errorMessage}</p>
    </div>
  )
}

