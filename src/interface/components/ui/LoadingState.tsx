/**
 * Loading State Component
 *
 * Reusable loading skeleton component for consistent loading states.
 */

import { Skeleton } from './Skeleton'
import { cn } from '@/lib/utils'

export interface LoadingStateProps {
  /** Number of skeleton items to show */
  count?: number
  /** Custom className */
  className?: string
  /** Show full page loading state */
  fullPage?: boolean
  /** Custom loading message */
  message?: string
}

/**
 * LoadingState Component
 *
 * Displays skeleton loaders for consistent loading states.
 */
export function LoadingState({
  count = 4,
  className = '',
  fullPage = false,
  message,
}: LoadingStateProps) {
  if (fullPage) {
    return (
      <div className={cn('flex flex-col items-center justify-center min-h-[400px]', className)}>
        {message && <p className="text-body-md text-fg-muted mb-4">{message}</p>}
        <div className="w-full max-w-md space-y-4">
          {[...Array(count)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-4', className)}>
      {message && <p className="text-body-sm text-fg-muted">{message}</p>}
      <div className="space-y-3">
        {[...Array(count)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  )
}

/**
 * Card Loading Skeleton
 *
 * Loading state specifically for card grids.
 */
export function CardLoadingState({
  count = 4,
  className = '',
}: {
  count?: number
  className?: string
}) {
  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-4', className)}>
      {[...Array(count)].map((_, i) => (
        <Skeleton key={i} className="h-48 w-full rounded-xl" />
      ))}
    </div>
  )
}

/**
 * Table Loading Skeleton
 *
 * Loading state specifically for data tables.
 */
export function TableLoadingState({
  rows = 5,
  columns = 4,
  className = '',
}: {
  rows?: number
  columns?: number
  className?: string
}) {
  return (
    <div className={cn('space-y-2', className)}>
      {[...Array(rows)].map((_, rowIndex) => (
        <div key={rowIndex} className="flex gap-4">
          {[...Array(columns)].map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-12 flex-1" />
          ))}
        </div>
      ))}
    </div>
  )
}

