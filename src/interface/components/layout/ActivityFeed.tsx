'use client'

/**
 * ActivityFeed Component
 *
 * Real-time notification and activity feed panel.
 * Slides in from the right on desktop, bottom sheet on mobile.
 */

import { useEffect, useRef, type ReactNode } from 'react'

// ============================================================================
// Types
// ============================================================================

export interface ActivityItem {
  id: string
  type: 'document' | 'verification' | 'payment' | 'system' | 'user' | 'security' | 'sponsor' | 'transaction'
  title: string
  description?: string
  timestamp: Date
  read: boolean
  icon?: ReactNode
  actionUrl?: string
}

export interface ActivityFeedProps {
  items: ActivityItem[]
  isOpen: boolean
  onClose: () => void
  onMarkAsRead?: (id: string) => void
  onMarkAllAsRead?: () => void
}

// ============================================================================
// Time Formatting
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`

  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

// ============================================================================
// Type Icons
// ============================================================================

function getTypeIcon(type: ActivityItem['type']): ReactNode {
  switch (type) {
    case 'document':
      return <DocumentIcon className="w-4 h-4" />
    case 'verification':
      return <VerifyIcon className="w-4 h-4" />
    case 'payment':
      return <PaymentIcon className="w-4 h-4" />
    case 'system':
      return <SystemIcon className="w-4 h-4" />
    case 'user':
      return <UserIcon className="w-4 h-4" />
    default:
      return <DefaultIcon className="w-4 h-4" />
  }
}

function getTypeColor(type: ActivityItem['type']): string {
  switch (type) {
    case 'document':
      return 'bg-info-bg text-info'
    case 'verification':
      return 'bg-success-bg text-success'
    case 'payment':
      return 'bg-warning-bg text-warning'
    case 'system':
      return 'bg-surface-tertiary text-fg-muted'
    case 'user':
      return 'bg-brand-primary-subtle text-brand'
    default:
      return 'bg-surface-tertiary text-fg-muted'
  }
}

// ============================================================================
// ActivityFeed Component
// ============================================================================

export function ActivityFeed({
  items,
  isOpen,
  onClose,
  onMarkAsRead,
  onMarkAllAsRead,
}: ActivityFeedProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Close on escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  // Trap focus when open
  useEffect(() => {
    if (isOpen && panelRef.current) {
      panelRef.current.focus()
    }
  }, [isOpen])

  const unreadCount = items.filter((item) => !item.read).length

  return (
    <>
      {/* Backdrop - mobile only */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`
          fixed right-0 top-0 z-50
          h-full w-full max-w-sm
          bg-surface-elevated
          border-l border-border-light
          shadow-xl
          transition-transform duration-300 ease-smooth
          flex flex-col
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}

          /* Mobile: bottom sheet style */
          max-lg:top-auto max-lg:bottom-0 max-lg:left-0
          max-lg:max-w-none max-lg:h-[70vh]
          max-lg:rounded-t-2xl max-lg:border-t max-lg:border-l-0
          ${isOpen ? 'max-lg:translate-y-0' : 'max-lg:translate-y-full'}
        `}
        role="complementary"
        aria-label="Activity feed"
      >
        {/* Mobile drag handle */}
        <div className="lg:hidden flex justify-center py-3">
          <div className="w-10 h-1 bg-border-strong rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-light">
          <div className="flex items-center gap-2">
            <h2 className="text-heading-sm text-fg">Activity</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-label-xs bg-brand text-white rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && onMarkAllAsRead && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="text-body-sm text-brand hover:underline"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-fg-muted hover:bg-surface-hover hover:text-fg transition-colors"
              aria-label="Close activity feed"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Activity list */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <div className="w-12 h-12 rounded-full bg-surface-tertiary flex items-center justify-center mb-4">
                <BellIcon className="w-6 h-6 text-fg-muted" />
              </div>
              <p className="text-heading-xs text-fg mb-1">No activity yet</p>
              <p className="text-body-sm text-fg-muted">
                Your recent activity will appear here
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border-light">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.read && onMarkAsRead) {
                        onMarkAsRead(item.id)
                      }
                      if (item.actionUrl) {
                        window.location.href = item.actionUrl
                      }
                    }}
                    className={`
                      w-full flex gap-3 p-4 text-left
                      transition-colors duration-150
                      hover:bg-surface-hover
                      ${!item.read ? 'bg-brand-primary-subtle/30' : ''}
                    `}
                  >
                    {/* Icon */}
                    <div
                      className={`
                        flex-shrink-0 w-8 h-8 rounded-lg
                        flex items-center justify-center
                        ${getTypeColor(item.type)}
                      `}
                    >
                      {item.icon ?? getTypeIcon(item.type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-label-md text-fg line-clamp-1">
                          {item.title}
                        </p>
                        {!item.read && (
                          <span className="flex-shrink-0 w-2 h-2 mt-1.5 bg-brand rounded-full" />
                        )}
                      </div>
                      {item.description && (
                        <p className="text-body-sm text-fg-muted line-clamp-2 mt-0.5">
                          {item.description}
                        </p>
                      )}
                      <p className="text-body-xs text-fg-placeholder mt-1">
                        {formatRelativeTime(item.timestamp)}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-border-light p-3">
            <a
              href="/notifications"
              className="
                block w-full py-2.5
                text-center text-label-md text-brand
                hover:bg-brand-primary-subtle rounded-lg
                transition-colors
              "
            >
              View all activity
            </a>
          </div>
        )}
      </div>
    </>
  )
}

// ============================================================================
// Icons
// ============================================================================

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function PaymentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
    </svg>
  )
}

function SystemIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function DefaultIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
  )
}

export default ActivityFeed
