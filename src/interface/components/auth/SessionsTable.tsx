'use client'

/**
 * SessionsTable Component
 *
 * Displays a list of active user sessions with device information,
 * location data, and the ability to revoke sessions.
 */

import { useState, useCallback, useMemo } from 'react'

import type { SessionsTableProps, UserSession } from './types'
import { formatSessionDate, parseUserAgent } from './utils'
import { Button } from '@/interface/components/ui/Button'
import { Card, CardHeader, CardContent } from '@/interface/components/ui/Card'
import { cn } from '@/lib/utils'

// ============================================================================
// Device Icons
// ============================================================================

function DesktopIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25"
      />
    </svg>
  )
}

function MobileIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"
      />
    </svg>
  )
}

function TabletIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10.5 19.5h3M6.75 2.25h10.5a2.25 2.25 0 012.25 2.25v15a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5v-15a2.25 2.25 0 012.25-2.25z"
      />
    </svg>
  )
}

function DeviceIcon({
  deviceType,
  className,
}: {
  deviceType: string
  className?: string
}) {
  const iconClass = cn('h-5 w-5', className)

  switch (deviceType.toLowerCase()) {
    case 'mobile':
      return <MobileIcon className={iconClass} />
    case 'tablet':
      return <TabletIcon className={iconClass} />
    default:
      return <DesktopIcon className={iconClass} />
  }
}

// ============================================================================
// Confirmation Dialog
// ============================================================================

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  isLoading?: boolean
}

function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  isLoading,
}: ConfirmDialogProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onCancel}
        aria-hidden="true"
      />

      {/* Dialog */}
      <div className="relative z-10 w-full max-w-md mx-4 bg-surface rounded-lg shadow-xl border border-border-light animate-scale-in">
        <div className="p-6">
          <h3
            id="confirm-dialog-title"
            className="text-heading-sm text-fg mb-2"
          >
            {title}
          </h3>
          <p className="text-body-sm text-fg-muted">{message}</p>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-surface-secondary rounded-b-lg border-t border-border-light">
          <Button
            variant="secondary"
            size="sm"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={onConfirm}
            loading={isLoading}
            loadingText="Revoking..."
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Skeleton Loader
// ============================================================================

function SessionRowSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4 animate-pulse">
      {/* Device icon skeleton */}
      <div className="flex-shrink-0">
        <div className="h-10 w-10 rounded-full bg-surface-tertiary" />
      </div>

      {/* Content skeleton */}
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-4 w-32 bg-surface-tertiary rounded" />
        <div className="h-3 w-48 bg-surface-tertiary rounded" />
      </div>

      {/* Meta skeleton */}
      <div className="hidden sm:flex flex-col items-end space-y-2">
        <div className="h-3 w-20 bg-surface-tertiary rounded" />
        <div className="h-3 w-16 bg-surface-tertiary rounded" />
      </div>

      {/* Action skeleton */}
      <div className="flex-shrink-0">
        <div className="h-8 w-16 bg-surface-tertiary rounded" />
      </div>
    </div>
  )
}

function SessionsTableSkeleton() {
  return (
    <div className="divide-y divide-border-light">
      {[1, 2, 3].map((i) => (
        <SessionRowSkeleton key={i} />
      ))}
    </div>
  )
}

// ============================================================================
// Empty State
// ============================================================================

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="h-12 w-12 rounded-full bg-surface-tertiary flex items-center justify-center mb-4">
        <DesktopIcon className="h-6 w-6 text-fg-muted" />
      </div>
      <h3 className="text-heading-sm text-fg mb-1">No active sessions</h3>
      <p className="text-body-sm text-fg-muted max-w-sm">
        You don&apos;t have any active sessions at the moment. Sessions will appear here
        when you sign in from different devices.
      </p>
    </div>
  )
}

// ============================================================================
// Session Row
// ============================================================================

interface SessionRowProps {
  session: UserSession
  isCurrent: boolean
  onRevoke: () => void
  index: number
}

function SessionRow({ session, isCurrent, onRevoke, index }: SessionRowProps) {
  // Parse user agent if deviceName contains user agent string
  const deviceInfo = useMemo(() => {
    // If we have specific browser/OS info, use it directly
    if (session.browser && session.operatingSystem) {
      return {
        browser: session.browser,
        os: session.operatingSystem,
        device: session.deviceName?.toLowerCase().includes('mobile')
          ? 'Mobile'
          : session.deviceName?.toLowerCase().includes('tablet')
            ? 'Tablet'
            : 'Desktop',
      }
    }
    // Otherwise try to parse from deviceName as user agent
    return parseUserAgent(session.deviceName || '')
  }, [session.browser, session.operatingSystem, session.deviceName])

  const locationText = useMemo(() => {
    const parts: string[] = []
    if (session.city) parts.push(session.city)
    if (session.country) parts.push(session.country)
    return parts.length > 0 ? parts.join(', ') : null
  }, [session.city, session.country])

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4',
        'transition-all duration-200 ease-out',
        'hover:bg-surface-secondary/50',
        'animate-fade-up'
      )}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Device Icon */}
      <div className="flex-shrink-0 hidden sm:block">
        <div
          className={cn(
            'h-10 w-10 rounded-full flex items-center justify-center',
            isCurrent
              ? 'bg-success/10 text-success'
              : 'bg-surface-tertiary text-fg-muted'
          )}
        >
          <DeviceIcon deviceType={deviceInfo.device} />
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Mobile device icon */}
          <div className="sm:hidden flex-shrink-0">
            <div
              className={cn(
                'h-8 w-8 rounded-full flex items-center justify-center',
                isCurrent
                  ? 'bg-success/10 text-success'
                  : 'bg-surface-tertiary text-fg-muted'
              )}
            >
              <DeviceIcon deviceType={deviceInfo.device} className="h-4 w-4" />
            </div>
          </div>

          <span className="text-label-md text-fg font-medium truncate">
            {deviceInfo.browser} on {deviceInfo.os}
          </span>

          {isCurrent && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-label-xs font-medium bg-success/10 text-success">
              This device
            </span>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-fg-muted">
          {locationText && (
            <span className="inline-flex items-center gap-1">
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                />
              </svg>
              {locationText}
            </span>
          )}

          <span className="inline-flex items-center gap-1">
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418"
              />
            </svg>
            {session.ipAddress}
          </span>
        </div>
      </div>

      {/* Last Activity */}
      <div className="flex-shrink-0 text-right hidden md:block">
        <div className="text-body-xs text-fg-muted">Last active</div>
        <div className="text-label-sm text-fg">
          {formatSessionDate(session.lastActivityAt)}
        </div>
      </div>

      {/* Mobile: Last Activity + Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-3 mt-2 sm:mt-0">
        <div className="md:hidden">
          <span className="text-body-xs text-fg-muted">
            {formatSessionDate(session.lastActivityAt)}
          </span>
        </div>

        {/* Revoke Button */}
        {!isCurrent && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRevoke}
            className="text-error hover:text-error hover:bg-error/10"
            aria-label={`Revoke session for ${deviceInfo.browser} on ${deviceInfo.os}`}
          >
            Revoke
          </Button>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Sessions Table
// ============================================================================

export function SessionsTable({
  sessions,
  currentSessionId,
  onRevokeSession,
  onRevokeAllOther,
  isLoading = false,
}: SessionsTableProps) {
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    type: 'single' | 'all'
    sessionId?: string
  }>({ open: false, type: 'single' })
  const [isRevoking, setIsRevoking] = useState(false)

  const otherSessionsCount = useMemo(
    () => sessions.filter((s) => s.id !== currentSessionId).length,
    [sessions, currentSessionId]
  )

  const handleRevokeClick = useCallback((sessionId: string) => {
    setConfirmDialog({ open: true, type: 'single', sessionId })
  }, [])

  const handleRevokeAllClick = useCallback(() => {
    setConfirmDialog({ open: true, type: 'all' })
  }, [])

  const handleConfirm = useCallback(async () => {
    setIsRevoking(true)
    try {
      if (confirmDialog.type === 'single' && confirmDialog.sessionId) {
        onRevokeSession?.(confirmDialog.sessionId)
      } else if (confirmDialog.type === 'all') {
        onRevokeAllOther?.()
      }
    } finally {
      setIsRevoking(false)
      setConfirmDialog({ open: false, type: 'single' })
    }
  }, [confirmDialog, onRevokeSession, onRevokeAllOther])

  const handleCancel = useCallback(() => {
    setConfirmDialog({ open: false, type: 'single' })
  }, [])

  // Sort sessions: current session first, then by last activity
  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => {
      if (a.id === currentSessionId) return -1
      if (b.id === currentSessionId) return 1
      return (
        new Date(b.lastActivityAt).getTime() -
        new Date(a.lastActivityAt).getTime()
      )
    })
  }, [sessions, currentSessionId])

  return (
    <>
      <Card padding="none" className="overflow-hidden">
        <CardHeader
          title="Active Sessions"
          description="Manage your active sessions across different devices"
          action={
            otherSessionsCount > 0 && !isLoading ? (
              <Button
                variant="danger"
                size="sm"
                onClick={handleRevokeAllClick}
                aria-label="Revoke all other sessions"
              >
                Revoke all other sessions
              </Button>
            ) : undefined
          }
          className="px-4 pt-4 pb-4 mb-0 border-b border-border-light -mx-0 -mt-0 rounded-t-lg"
        />

        <CardContent>
          {isLoading ? (
            <SessionsTableSkeleton />
          ) : sessions.length === 0 ? (
            <EmptyState />
          ) : (
            <div
              className="divide-y divide-border-light"
              role="list"
              aria-label="Active sessions"
            >
              {sortedSessions.map((session, index) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  isCurrent={session.id === currentSessionId}
                  onRevoke={() => handleRevokeClick(session.id)}
                  index={index}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={
          confirmDialog.type === 'all'
            ? 'Revoke all other sessions?'
            : 'Revoke this session?'
        }
        message={
          confirmDialog.type === 'all'
            ? `This will sign you out from ${otherSessionsCount} other device${otherSessionsCount === 1 ? '' : 's'}. You will need to sign in again on those devices.`
            : 'This will sign you out from this device. You will need to sign in again to use this device.'
        }
        confirmLabel={confirmDialog.type === 'all' ? 'Revoke all' : 'Revoke'}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        isLoading={isRevoking}
      />
    </>
  )
}

SessionsTable.displayName = 'SessionsTable'

export default SessionsTable
