'use client'

/**
 * NotificationBell Component
 *
 * Bell icon for TopBar with:
 * - Bell icon with unread count badge
 * - Badge shows count (max "9+")
 * - Click toggles NotificationCenter dropdown
 * - Pulse animation for new notifications
 * - Uses useNotifications hook
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { useNotifications } from './NotificationProvider'
import { NotificationCenter } from './NotificationCenter'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface NotificationBellProps {
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function BellIcon({ className }: { className?: string }) {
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
        d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
      />
    </svg>
  )
}

// ============================================================================
// NotificationBell Component
// ============================================================================

export function NotificationBell({ className = '' }: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const { unreadCount, hasNewNotification, clearNewNotificationFlag } = useNotifications()

  // Format badge count (max "9+")
  const badgeText = unreadCount > 9 ? '9+' : unreadCount.toString()

  // Handle toggle
  const handleToggle = useCallback(() => {
    setIsOpen((prev) => !prev)
    if (hasNewNotification) {
      clearNewNotificationFlag()
    }
  }, [hasNewNotification, clearNewNotificationFlag])

  // Close dropdown
  const handleClose = useCallback(() => {
    setIsOpen(false)
  }, [])

  // Close on click outside
  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Close on escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen])

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={handleToggle}
        className={cn(
          'relative p-2.5 rounded-lg',
          'text-fg-muted hover:text-fg',
          'hover:bg-surface-hover',
          'transition-colors duration-150',
          'focus-ring',
          isOpen && 'bg-surface-hover text-fg'
        )}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls="notification-center"
      >
        <BellIcon className="w-5 h-5" />

        {/* Unread Badge */}
        {unreadCount > 0 && (
          <span
            className={cn(
              'absolute -top-0.5 -right-0.5',
              'flex items-center justify-center',
              'min-w-[18px] h-[18px] px-1',
              'text-[10px] font-bold text-white',
              'bg-error rounded-full',
              hasNewNotification && 'animate-pulse'
            )}
            aria-hidden="true"
          >
            {badgeText}
          </span>
        )}

        {/* Pulse ring animation for new notifications */}
        {hasNewNotification && unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 w-[18px] h-[18px] bg-error rounded-full animate-ping opacity-75"
            aria-hidden="true"
          />
        )}
      </button>

      {/* Notification Center Dropdown */}
      {isOpen && (
        <NotificationCenter
          id="notification-center"
          onClose={handleClose}
        />
      )}
    </div>
  )
}

export default NotificationBell
