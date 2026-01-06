'use client'

/**
 * Admin Notifications Page
 *
 * System-wide notification management and broadcasting.
 */

import { useState } from 'react'
import { Button, Card, CardContent, Badge, Input } from '@/interface/components/ui'
import { useNotifications, useUnreadNotificationsCount } from '@/lib/react-query/hooks'
import {
  Bell,
  Send,
  Users,
  Clock,
  Filter,
  Search,
  Plus,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'

// ============================================================================
// Types
// ============================================================================

type NotificationType = 'all' | 'system' | 'user' | 'security' | 'maintenance'

// ============================================================================
// Main Component
// ============================================================================

export default function AdminNotificationsPage() {
  const [filter, setFilter] = useState<NotificationType>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, _setPage] = useState(1)

  // Fetch notifications
  const { data: notificationsData, isLoading } = useNotifications(page, 20)
  const { data: unreadCount } = useUnreadNotificationsCount()

  const notifications = notificationsData?.items ?? []
  const filteredNotifications =
    filter === 'all'
      ? notifications
      : notifications.filter((n) => n.type === filter)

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

  const filterOptions: { value: NotificationType; label: string; count?: number }[] = [
    { value: 'all', label: 'All', count: notifications.length },
    { value: 'system', label: 'System' },
    { value: 'user', label: 'User' },
    { value: 'security', label: 'Security' },
    { value: 'maintenance', label: 'Maintenance' },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">System Notifications</h1>
          <p className="text-body-md text-fg-muted">
            Manage platform-wide notifications and broadcasts
          </p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Broadcast Notification
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Bell className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Notifications</p>
                <p className="text-heading-md font-semibold text-fg">{notifications.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-warning-subtle flex items-center justify-center">
                <Clock className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Unread</p>
                <p className="text-heading-md font-semibold text-fg">
                  {unreadCount?.count ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <Send className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Sent Today</p>
                <p className="text-heading-md font-semibold text-fg">1,234</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Users className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Active Broadcasts</p>
                <p className="text-heading-md font-semibold text-fg">3</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                type="text"
                placeholder="Search notifications..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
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
          </div>
        </CardContent>
      </Card>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Bell className="w-12 h-12 text-fg-muted mx-auto mb-4" />
              <h3 className="text-heading-md font-semibold text-fg mb-2">No notifications</h3>
              <p className="text-body-sm text-fg-muted">
                {searchQuery
                  ? 'Try adjusting your search or filters'
                  : 'No system notifications to display'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <Card key={notification.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-medium text-fg">{notification.title}</h4>
                      {!notification.readAt && (
                        <Badge variant="brand" className="flex-shrink-0">
                          New
                        </Badge>
                      )}
                    </div>
                    <p className="text-body-sm text-fg-muted mb-2">{notification.body || notification.title}</p>
                    <span className="text-body-xs text-fg-muted">
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

