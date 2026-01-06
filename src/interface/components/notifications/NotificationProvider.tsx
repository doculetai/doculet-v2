'use client'

/**
 * NotificationProvider Component
 *
 * React Context for managing in-app notifications with:
 * - Supabase Realtime subscription for live updates
 * - State management for notifications, unread count, loading state
 * - Actions: markAsRead, markAllAsRead, deleteNotification
 * - Auto-fetch initial notifications on mount
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { RealtimeChannel, RealtimePostgresInsertPayload } from '@supabase/supabase-js'

// ============================================================================
// Types
// ============================================================================

export type NotificationCategory =
  | 'verification'
  | 'document'
  | 'payment'
  | 'sponsorship'
  | 'application'
  | 'security'
  | 'marketing'
  | 'system'

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent'

export interface Notification {
  id: string
  userId: string
  title: string
  body: string
  category: NotificationCategory
  priority: NotificationPriority
  isRead: boolean
  readAt: string | null
  actionUrl: string | null
  actionLabel: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface NotificationFilters {
  category: NotificationCategory | 'all'
  readStatus: 'all' | 'unread' | 'read'
}

export interface NotificationPagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface NotificationContextValue {
  // State
  notifications: Notification[]
  unreadCount: number
  isLoading: boolean
  isConnected: boolean
  filters: NotificationFilters
  pagination: NotificationPagination
  hasNewNotification: boolean

  // Actions
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  deleteNotification: (id: string) => Promise<void>
  setFilters: (filters: Partial<NotificationFilters>) => void
  setPage: (page: number) => void
  refreshNotifications: () => Promise<void>
  clearNewNotificationFlag: () => void
}

// ============================================================================
// Context
// ============================================================================

const NotificationContext = createContext<NotificationContextValue | null>(null)

// ============================================================================
// Provider Props
// ============================================================================

export interface NotificationProviderProps {
  children: ReactNode
  userId?: string
  pageSize?: number
}

// ============================================================================
// Supabase Browser Client
// ============================================================================

function getSupabaseBrowserClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase environment variables not configured')
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey, {
    db: {
      schema: 'doculet_v2',
    },
  })
}

// ============================================================================
// Provider Component
// ============================================================================

export function NotificationProvider({
  children,
  userId,
  pageSize = 10,
}: NotificationProviderProps) {
  // State
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isConnected, setIsConnected] = useState(false)
  const [hasNewNotification, setHasNewNotification] = useState(false)
  const [filters, setFiltersState] = useState<NotificationFilters>({
    category: 'all',
    readStatus: 'all',
  })
  const [pagination, setPagination] = useState<NotificationPagination>({
    page: 1,
    pageSize,
    total: 0,
    totalPages: 0,
  })

  // ============================================================================
  // Fetch Notifications
  // ============================================================================

  const fetchNotifications = useCallback(async () => {
    if (!userId) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)

    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        pageSize: pagination.pageSize.toString(),
      })

      if (filters.category !== 'all') {
        params.set('category', filters.category)
      }

      if (filters.readStatus !== 'all') {
        params.set('isRead', filters.readStatus === 'read' ? 'true' : 'false')
      }

      const response = await fetch(`/api/v2/notifications?${params.toString()}`)

      if (response.ok) {
        const data = await response.json()
        const items = data.data?.items ?? []
        const meta = data.data?.meta ?? {}

        setNotifications(
          items.map((item: Record<string, unknown>) => ({
            id: item.id as string,
            userId: item.user_id as string,
            title: item.title as string,
            body: item.body as string,
            category: (item.category as NotificationCategory) ?? 'system',
            priority: (item.priority as NotificationPriority) ?? 'normal',
            isRead: (item.is_read as boolean) ?? false,
            readAt: item.read_at as string | null,
            actionUrl: item.action_url as string | null,
            actionLabel: item.action_label as string | null,
            metadata: item.metadata as Record<string, unknown> | null,
            createdAt: item.created_at as string,
            updatedAt: item.updated_at as string,
          }))
        )

        setPagination((prev) => ({
          ...prev,
          total: meta.total ?? 0,
          totalPages: meta.totalPages ?? Math.ceil((meta.total ?? 0) / prev.pageSize),
        }))
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setIsLoading(false)
    }
  }, [userId, pagination.page, pagination.pageSize, filters])

  // ============================================================================
  // Fetch Unread Count
  // ============================================================================

  const fetchUnreadCount = useCallback(async () => {
    if (!userId) return

    try {
      const response = await fetch('/api/v2/notifications/unread-count')
      if (response.ok) {
        const data = await response.json()
        setUnreadCount(data.data?.count ?? 0)
      }
    } catch (error) {
      console.error('Failed to fetch unread count:', error)
    }
  }, [userId])

  // ============================================================================
  // Mark as Read
  // ============================================================================

  const markAsRead = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/v2/notifications/${id}/read`, {
        method: 'POST',
      })

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
          )
        )
        setUnreadCount((prev) => Math.max(0, prev - 1))
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }, [])

  // ============================================================================
  // Mark All as Read
  // ============================================================================

  const markAllAsRead = useCallback(async () => {
    try {
      const response = await fetch('/api/v2/notifications/read-all', {
        method: 'POST',
      })

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
        )
        setUnreadCount(0)
      }
    } catch (error) {
      console.error('Failed to mark all as read:', error)
    }
  }, [])

  // ============================================================================
  // Delete Notification
  // ============================================================================

  const deleteNotification = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/v2/notifications/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setNotifications((prev) => {
          const notification = prev.find((n) => n.id === id)
          if (notification && !notification.isRead) {
            setUnreadCount((count) => Math.max(0, count - 1))
          }
          return prev.filter((n) => n.id !== id)
        })
        setPagination((prev) => ({
          ...prev,
          total: Math.max(0, prev.total - 1),
          totalPages: Math.ceil(Math.max(0, prev.total - 1) / prev.pageSize),
        }))
      }
    } catch (error) {
      console.error('Failed to delete notification:', error)
    }
  }, [])

  // ============================================================================
  // Filters and Pagination
  // ============================================================================

  const setFilters = useCallback((newFilters: Partial<NotificationFilters>) => {
    setFiltersState((prev) => ({ ...prev, ...newFilters }))
    setPagination((prev) => ({ ...prev, page: 1 })) // Reset to first page
  }, [])

  const setPage = useCallback((page: number) => {
    setPagination((prev) => ({ ...prev, page }))
  }, [])

  const refreshNotifications = useCallback(async () => {
    await Promise.all([fetchNotifications(), fetchUnreadCount()])
  }, [fetchNotifications, fetchUnreadCount])

  const clearNewNotificationFlag = useCallback(() => {
    setHasNewNotification(false)
  }, [])

  // ============================================================================
  // Initial Fetch
  // ============================================================================

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  useEffect(() => {
    fetchUnreadCount()
  }, [fetchUnreadCount])

  // ============================================================================
  // Supabase Realtime Subscription
  // ============================================================================

  useEffect(() => {
    if (!userId) return

    let channel: RealtimeChannel | null = null

    const setupRealtimeSubscription = () => {
      try {
        const supabase = getSupabaseBrowserClient()

        channel = supabase
          .channel(`notifications:${userId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'doculet_v2',
              table: 'notifications',
              filter: `user_id=eq.${userId}`,
            },
            (payload: RealtimePostgresInsertPayload<Record<string, unknown>>) => {
              const newNotification: Notification = {
                id: payload.new.id as string,
                userId: payload.new.user_id as string,
                title: payload.new.title as string,
                body: payload.new.body as string,
                category: (payload.new.category as NotificationCategory) ?? 'system',
                priority: (payload.new.priority as NotificationPriority) ?? 'normal',
                isRead: false,
                readAt: null,
                actionUrl: payload.new.action_url as string | null,
                actionLabel: payload.new.action_label as string | null,
                metadata: payload.new.metadata as Record<string, unknown> | null,
                createdAt: payload.new.created_at as string,
                updatedAt: payload.new.updated_at as string,
              }

              // Add to beginning of list if on first page and matching filters
              setNotifications((prev) => {
                const matchesFilters =
                  (filters.category === 'all' || filters.category === newNotification.category) &&
                  (filters.readStatus === 'all' || filters.readStatus === 'unread')

                if (pagination.page === 1 && matchesFilters) {
                  return [newNotification, ...prev.slice(0, pagination.pageSize - 1)]
                }
                return prev
              })

              setUnreadCount((prev) => prev + 1)
              setHasNewNotification(true)
              setPagination((prev) => ({
                ...prev,
                total: prev.total + 1,
                totalPages: Math.ceil((prev.total + 1) / prev.pageSize),
              }))
            }
          )
          .subscribe((status) => {
            setIsConnected(status === 'SUBSCRIBED')
          })
      } catch (error) {
        console.error('Failed to setup realtime subscription:', error)
        setIsConnected(false)
      }
    }

    setupRealtimeSubscription()

    return () => {
      if (channel) {
        const supabase = getSupabaseBrowserClient()
        supabase.removeChannel(channel)
      }
    }
  }, [userId, filters, pagination.page, pagination.pageSize])

  // ============================================================================
  // Context Value
  // ============================================================================

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      isConnected,
      filters,
      pagination,
      hasNewNotification,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      setFilters,
      setPage,
      refreshNotifications,
      clearNewNotificationFlag,
    }),
    [
      notifications,
      unreadCount,
      isLoading,
      isConnected,
      filters,
      pagination,
      hasNewNotification,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      setFilters,
      setPage,
      refreshNotifications,
      clearNewNotificationFlag,
    ]
  )

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}

// ============================================================================
// Hook
// ============================================================================

export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }

  return context
}

export default NotificationProvider
