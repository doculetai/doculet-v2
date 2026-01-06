'use client'

/**
 * NotificationCenter Component
 *
 * Dropdown panel with:
 * - Header with "Notifications" title and "Mark all read" button
 * - NotificationFilters component
 * - NotificationList component
 * - Fixed position dropdown from bell
 * - Click outside to close
 * - Max height with scroll
 */

import { useNotifications } from './NotificationProvider'
import { NotificationItem } from './NotificationItem'
import { cn } from '@/lib/utils'

// ============================================================================
// Inline Components for NotificationCenter
// These components integrate directly with the NotificationProvider context
// for a seamless dropdown experience. The exported NotificationFilters and
// NotificationList components in separate files have different interfaces
// designed for standalone use on full notification pages.
// ============================================================================

interface InlineFiltersProps {
  className?: string
}

function InlineFilters({ className }: InlineFiltersProps) {
  const { filters, setFilters } = useNotifications()

  const categories = [
    { value: 'all', label: 'All' },
    { value: 'verification', label: 'Verification' },
    { value: 'document', label: 'Document' },
    { value: 'payment', label: 'Payment' },
    { value: 'sponsorship', label: 'Sponsorship' },
    { value: 'application', label: 'Application' },
    { value: 'security', label: 'Security' },
    { value: 'system', label: 'System' },
  ] as const

  const readStatuses = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
    { value: 'read', label: 'Read' },
  ] as const

  return (
    <div className={cn('flex items-center gap-4', className)}>
      <select
        value={filters.category}
        onChange={(e) => setFilters({ category: e.target.value as typeof filters.category })}
        className="text-label-sm bg-transparent border border-border-light rounded-md px-2 py-1 focus-ring"
        aria-label="Filter by category"
      >
        {categories.map((cat) => (
          <option key={cat.value} value={cat.value}>
            {cat.label}
          </option>
        ))}
      </select>
      <select
        value={filters.readStatus}
        onChange={(e) => setFilters({ readStatus: e.target.value as typeof filters.readStatus })}
        className="text-label-sm bg-transparent border border-border-light rounded-md px-2 py-1 focus-ring"
        aria-label="Filter by read status"
      >
        {readStatuses.map((status) => (
          <option key={status.value} value={status.value}>
            {status.label}
          </option>
        ))}
      </select>
    </div>
  )
}

interface InlineListProps {
  onItemClick?: () => void
  className?: string
}

function InlineList({ onItemClick, className }: InlineListProps) {
  const { notifications, isLoading, pagination, setPage } = useNotifications()

  if (isLoading) {
    return (
      <div className={cn('flex items-center justify-center py-8', className)}>
        <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (notifications.length === 0) {
    return (
      <div className={cn('flex flex-col items-center justify-center py-8 px-4', className)}>
        <p className="text-body-sm text-fg-muted">No notifications</p>
      </div>
    )
  }

  return (
    <div className={className}>
      <div className="divide-y divide-border-light">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onItemClick={onItemClick}
          />
        ))}
      </div>
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 py-3 border-t border-border-light">
          <button
            type="button"
            onClick={() => setPage(pagination.page - 1)}
            disabled={pagination.page <= 1}
            className="px-2 py-1 text-label-xs text-fg-muted hover:text-fg disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-label-xs text-fg-muted">
            {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages}
            className="px-2 py-1 text-label-xs text-fg-muted hover:text-fg disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Types
// ============================================================================

export interface NotificationCenterProps {
  id?: string
  onClose: () => void
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function CheckAllIcon({ className }: { className?: string }) {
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
        d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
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
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
      />
    </svg>
  )
}

// ============================================================================
// NotificationCenter Component
// ============================================================================

export function NotificationCenter({
  id,
  onClose,
  className = '',
}: NotificationCenterProps) {
  const {
    unreadCount,
    isConnected,
    isLoading,
    markAllAsRead,
    refreshNotifications,
  } = useNotifications()

  const handleMarkAllRead = async () => {
    await markAllAsRead()
  }

  const handleRefresh = async () => {
    await refreshNotifications()
  }

  return (
    <div
      id={id}
      role="dialog"
      aria-label="Notifications"
      aria-modal="true"
      className={cn(
        // Positioning
        'absolute right-0 top-full mt-2',
        'w-[360px] sm:w-[420px]',
        // Visual
        'bg-surface-elevated rounded-xl',
        'border border-border-light',
        'shadow-dropdown',
        'overflow-hidden',
        // Animation
        'animate-scale-in origin-top-right',
        // Z-index
        'z-50',
        className
      )}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-border-light bg-surface-tertiary">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-label-md text-fg font-semibold">Notifications</h2>
            {/* Connection indicator */}
            <span
              className={cn(
                'w-2 h-2 rounded-full',
                isConnected ? 'bg-success' : 'bg-fg-muted'
              )}
              title={isConnected ? 'Connected' : 'Disconnected'}
              aria-label={isConnected ? 'Real-time connected' : 'Real-time disconnected'}
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Refresh button */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className={cn(
                'p-1.5 rounded-md',
                'text-fg-muted hover:text-fg hover:bg-surface-hover',
                'transition-colors duration-150',
                'focus-ring',
                isLoading && 'animate-spin'
              )}
              aria-label="Refresh notifications"
            >
              <RefreshIcon className="w-4 h-4" />
            </button>

            {/* Mark all read button */}
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className={cn(
                  'flex items-center gap-1.5',
                  'px-2 py-1 rounded-md',
                  'text-label-xs text-brand',
                  'hover:bg-surface-hover',
                  'transition-colors duration-150',
                  'focus-ring'
                )}
              >
                <CheckAllIcon className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 py-2 border-b border-border-light">
        <InlineFilters />
      </div>

      {/* Notifications List */}
      <div className="max-h-[400px] overflow-y-auto">
        <InlineList onItemClick={onClose} />
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-border-light bg-surface-tertiary">
        <a
          href="/notifications"
          onClick={onClose}
          className={cn(
            'block text-center',
            'text-label-sm text-brand',
            'hover:text-brand-hover',
            'transition-colors duration-150',
            'focus-ring rounded'
          )}
        >
          View all notifications
        </a>
      </div>
    </div>
  )
}

export default NotificationCenter
