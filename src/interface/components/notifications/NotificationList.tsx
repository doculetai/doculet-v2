'use client'

/**
 * NotificationList Component
 *
 * Paginated notification list with:
 * - Uses NotificationItem component for each notification
 * - Traditional pagination (page numbers, not infinite scroll)
 * - Empty state when no notifications
 * - Loading skeleton state
 * - Accessible navigation
 */

import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { NotificationItem } from './NotificationItem'
import type { Notification } from './NotificationProvider'

// ============================================================================
// Types
// ============================================================================

export interface NotificationListProps {
  /** Array of notifications to display */
  notifications: Notification[]
  /** Loading state */
  isLoading?: boolean
  /** Current page number (1-indexed) */
  page: number
  /** Total number of pages */
  totalPages: number
  /** Callback when page changes */
  onPageChange: (page: number) => void
  /** Callback when a notification item is clicked */
  onItemClick?: () => void
  /** Additional class name */
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function BellOffIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.143 17.082a24.248 24.248 0 003.844.148m-3.844-.148a23.856 23.856 0 01-5.455-1.31 8.964 8.964 0 002.3-5.542m3.155 6.852a3 3 0 005.667 1.97m1.965-2.277L21 21m-4.225-4.225a23.81 23.81 0 003.536-1.003A8.967 8.967 0 0118 9.75V9A6 6 0 006.53 6.53m10.245 10.245L6.53 6.53M3 3l3.53 3.53"
      />
    </svg>
  )
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
    </svg>
  )
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  )
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function NotificationSkeleton() {
  return (
    <div className="flex items-start gap-3 px-4 py-3" aria-hidden="true">
      {/* Icon placeholder */}
      <div className="flex-shrink-0 w-9 h-9 rounded-full bg-surface-tertiary animate-skeleton" />

      {/* Content placeholder */}
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-4 w-3/4 bg-surface-tertiary rounded animate-skeleton" />
        <div className="h-3 w-full bg-surface-tertiary rounded animate-skeleton" />
        <div className="h-3 w-1/4 bg-surface-tertiary rounded animate-skeleton" />
      </div>
    </div>
  )
}

function LoadingSkeletonList() {
  return (
    <div className="divide-y divide-border-light" role="status" aria-label="Loading notifications">
      {Array.from({ length: 5 }).map((_, index) => (
        <NotificationSkeleton key={`skeleton-${index}`} />
      ))}
      <span className="sr-only">Loading notifications...</span>
    </div>
  )
}

// ============================================================================
// Empty State
// ============================================================================

function EmptyState() {
  return (
    <div
      className="flex flex-col items-center justify-center py-12 px-4 text-center"
      role="status"
      aria-label="No notifications"
    >
      <div className="w-16 h-16 mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
        <BellOffIcon className="w-8 h-8 text-fg-muted" />
      </div>
      <h3 className="text-body-lg font-medium text-fg mb-1">No notifications</h3>
      <p className="text-body-sm text-fg-muted max-w-sm">
        You're all caught up! New notifications will appear here when you receive them.
      </p>
    </div>
  )
}

// ============================================================================
// Pagination Component
// ============================================================================

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  // Generate page numbers to display
  const pageNumbers = useMemo(() => {
    const pages: (number | 'ellipsis')[] = []
    const maxVisiblePages = 5

    if (totalPages <= maxVisiblePages) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Always show first page
      pages.push(1)

      if (page > 3) {
        pages.push('ellipsis')
      }

      // Show pages around current page
      const start = Math.max(2, page - 1)
      const end = Math.min(totalPages - 1, page + 1)

      for (let i = start; i <= end; i++) {
        pages.push(i)
      }

      if (page < totalPages - 2) {
        pages.push('ellipsis')
      }

      // Always show last page
      if (totalPages > 1) {
        pages.push(totalPages)
      }
    }

    return pages
  }, [page, totalPages])

  if (totalPages <= 1) {
    return null
  }

  return (
    <nav
      className="flex items-center justify-center gap-1 px-4 py-4"
      role="navigation"
      aria-label="Pagination"
    >
      {/* Previous button */}
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className={cn(
          'inline-flex items-center justify-center',
          'w-8 h-8 rounded-md',
          'text-fg-muted hover:text-fg hover:bg-surface-hover',
          'transition-colors duration-150',
          'focus-ring',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent'
        )}
        aria-label="Go to previous page"
      >
        <ChevronLeftIcon className="w-4 h-4" />
      </button>

      {/* Page numbers */}
      <div className="flex items-center gap-1">
        {pageNumbers.map((pageNum, index) => {
          if (pageNum === 'ellipsis') {
            return (
              <span
                key={`ellipsis-${index}`}
                className="w-8 h-8 flex items-center justify-center text-fg-muted"
                aria-hidden="true"
              >
                ...
              </span>
            )
          }

          const isCurrentPage = pageNum === page

          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              disabled={isCurrentPage}
              aria-label={`Page ${pageNum}`}
              aria-current={isCurrentPage ? 'page' : undefined}
              className={cn(
                'inline-flex items-center justify-center',
                'w-8 h-8 rounded-md',
                'text-label-sm font-medium',
                'transition-colors duration-150',
                'focus-ring',
                isCurrentPage
                  ? 'bg-brand text-white cursor-default'
                  : 'text-fg-muted hover:text-fg hover:bg-surface-hover'
              )}
            >
              {pageNum}
            </button>
          )
        })}
      </div>

      {/* Next button */}
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        className={cn(
          'inline-flex items-center justify-center',
          'w-8 h-8 rounded-md',
          'text-fg-muted hover:text-fg hover:bg-surface-hover',
          'transition-colors duration-150',
          'focus-ring',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent'
        )}
        aria-label="Go to next page"
      >
        <ChevronRightIcon className="w-4 h-4" />
      </button>
    </nav>
  )
}

// ============================================================================
// NotificationList Component
// ============================================================================

export function NotificationList({
  notifications,
  isLoading = false,
  page,
  totalPages,
  onPageChange,
  onItemClick,
  className,
}: NotificationListProps) {
  // Show loading skeleton
  if (isLoading && notifications.length === 0) {
    return (
      <div className={cn('bg-surface rounded-lg border border-border-light', className)}>
        <LoadingSkeletonList />
      </div>
    )
  }

  // Show empty state
  if (!isLoading && notifications.length === 0) {
    return (
      <div className={cn('bg-surface rounded-lg border border-border-light', className)}>
        <EmptyState />
      </div>
    )
  }

  return (
    <div
      className={cn('bg-surface rounded-lg border border-border-light', className)}
      role="region"
      aria-label="Notifications list"
    >
      {/* Notification items */}
      <ul
        className={cn(
          'divide-y divide-border-light',
          isLoading && 'opacity-60 pointer-events-none'
        )}
        role="list"
        aria-busy={isLoading}
      >
        {notifications.map((notification) => (
          <li key={notification.id}>
            <NotificationItem
              notification={notification}
              onItemClick={onItemClick}
            />
          </li>
        ))}
      </ul>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="border-t border-border-light">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  )
}

NotificationList.displayName = 'NotificationList'
