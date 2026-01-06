'use client'

/**
 * Sponsor Notifications Page
 *
 * Notification center and preferences for sponsors.
 */

import { useState } from 'react'
import { Button, Badge, Card, CardContent } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  useNotifications,
  useUnreadNotificationsCount,
  useMarkNotificationAsRead,
  useMarkNotificationAsUnread,
  useMarkAllNotificationsAsRead,
} from '@/lib/react-query/hooks'
import {
  Bell,
  FileText,
  Shield,
  CreditCard,
  Users,
  Filter,
  Check,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatRelativeTime } from '@/lib/utils/dates'

// ============================================================================
// Types
// ============================================================================

type NotificationType = 'document' | 'verification' | 'payment' | 'student' | 'attestation' | 'system' | 'all'

// ============================================================================
// Components
// ============================================================================

function NotificationIcon({ type }: { type: string }) {
  const iconClass = 'w-5 h-5'
  switch (type) {
    case 'document':
      return <FileText className={iconClass} />
    case 'verification':
      return <Shield className={iconClass} />
    case 'payment':
      return <CreditCard className={iconClass} />
    case 'student':
    case 'attestation':
      return <Users className={iconClass} />
    default:
      return <Bell className={iconClass} />
  }
}

function NotificationItem({
  notification,
  onMarkRead,
  onMarkUnread,
}: {
  notification: {
    id: string
    type: string
    title: string
    message: string
    read: boolean
    createdAt: string
  }
  onMarkRead: (id: string) => void
  onMarkUnread: (id: string) => void
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-4 p-4 rounded-lg border transition-colors',
        notification.read
          ? 'bg-surface border-border-light'
          : 'bg-brand-primary-subtle border-brand-primary/20'
      )}
    >
      <div className="w-10 h-10 rounded-lg bg-surface-tertiary flex items-center justify-center flex-shrink-0">
        <NotificationIcon type={notification.type} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h4 className={cn('font-medium text-fg', !notification.read && 'font-semibold')}>
            {notification.title}
          </h4>
          {!notification.read && (
            <Badge variant="brand" className="flex-shrink-0">
              New
            </Badge>
          )}
        </div>
        <p className="text-body-sm text-fg-muted mb-2">{notification.message}</p>
        <div className="flex items-center gap-4">
          <span className="text-body-xs text-fg-muted">
            {formatRelativeTime(notification.createdAt)}
          </span>
          <div className="flex items-center gap-2">
            {notification.read ? (
              <button
                onClick={() => onMarkUnread(notification.id)}
                className="text-body-xs text-fg-muted hover:text-fg transition-colors flex items-center gap-1"
              >
                <X className="w-3 h-3" />
                Mark unread
              </button>
            ) : (
              <button
                onClick={() => onMarkRead(notification.id)}
                className="text-body-xs text-brand hover:text-brand-hover transition-colors flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                Mark read
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function SponsorNotificationsPage() {
  const [filter, setFilter] = useState<NotificationType>('all')
  const [page, setPage] = useState(1)

  // Fetch notifications
  const { data: notificationsData, isLoading, error } = useNotifications(page, 20)
  const { data: unreadCount } = useUnreadNotificationsCount()

  const notifications = notificationsData?.items ?? []
  const filteredNotifications =
    filter === 'all'
      ? notifications
      : notifications.filter((n) => n.type === filter)

  // Notification mutation hooks
  const markAsRead = useMarkNotificationAsRead()
  const markAsUnread = useMarkNotificationAsUnread()
  const markAllAsRead = useMarkAllNotificationsAsRead()

  // Handle mark as read/unread
  const handleMarkRead = async (id: string) => {
    try {
      await markAsRead.mutateAsync(id)
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }

  const handleMarkUnread = async (id: string) => {
    try {
      await markAsUnread.mutateAsync(id)
    } catch (error) {
      console.error('Failed to mark notification as unread:', error)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead.mutateAsync()
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-tertiary rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <EmptyState
        variant="generic"
        title="Failed to load notifications"
        description={error.message || 'Unable to load notifications. Please try again.'}
        actionLabel="Retry"
        onAction={() => window.location.reload()}
      />
    )
  }

  const filterOptions: { value: NotificationType; label: string; count?: number }[] = [
    { value: 'all', label: 'All', count: notifications.length },
    { value: 'student', label: 'Students' },
    { value: 'attestation', label: 'Attestations' },
    { value: 'document', label: 'Documents' },
    { value: 'verification', label: 'Verifications' },
    { value: 'payment', label: 'Payments' },
    { value: 'system', label: 'System' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Notifications</h1>
          <p className="text-body-md text-fg-muted">
            {unreadCount?.count ? `${unreadCount.count} unread notifications` : 'All caught up!'}
          </p>
        </div>
        {unreadCount && unreadCount.count > 0 && (
          <Button variant="outline" onClick={handleMarkAllRead} className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-fg-muted" />
            {filterOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setFilter(option.value)}
                className={cn(
                  'px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                  filter === option.value
                    ? 'bg-brand text-white'
                    : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                )}
              >
                {option.label}
                {option.count !== undefined && (
                  <Badge variant="secondary" className="ml-2">
                    {option.count}
                  </Badge>
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <EmptyState
          variant="generic"
          title="No notifications"
          description={
            filter === 'all'
              ? "You're all caught up! No notifications to show."
              : `No ${filter} notifications found.`
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={{
                id: notification.id,
                type: notification.type,
                title: notification.title,
                message: notification.title, // Use title as message if message doesn't exist
                read: false, // Default to unread if read property doesn't exist
                createdAt: notification.createdAt,
              }}
              onMarkRead={handleMarkRead}
              onMarkUnread={handleMarkUnread}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {notificationsData?.hasMore && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => setPage(page + 1)}
            disabled={isLoading}
          >
            Load More
          </Button>
        </div>
      )}
    </div>
  )
}

