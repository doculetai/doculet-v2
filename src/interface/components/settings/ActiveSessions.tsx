'use client'

/**
 * Active Sessions Component
 *
 * Display and manage active login sessions across devices.
 */

import { useState } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { Badge } from '@/interface/components/ui/Badge'
import { SettingsSection } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export interface Session {
  id: string
  deviceName: string
  deviceType: 'desktop' | 'mobile' | 'tablet'
  browser: string
  location: string
  ipAddress: string
  lastActive: Date
  isCurrent: boolean
}

export interface ActiveSessionsProps {
  /** List of active sessions */
  sessions: Session[]
  /** Callback to revoke a session */
  onRevokeSession?: (sessionId: string) => Promise<void>
  /** Callback to revoke all other sessions */
  onRevokeAllOther?: () => Promise<void>
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function DesktopIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
    </svg>
  )
}

function MobileIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
    </svg>
  )
}

function TabletIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5h3m-6.75 2.25h10.5a2.25 2.25 0 002.25-2.25v-15a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 4.5v15a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
    </svg>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function getDeviceIcon(deviceType: Session['deviceType'], className?: string) {
  switch (deviceType) {
    case 'mobile':
      return <MobileIcon className={className} />
    case 'tablet':
      return <TabletIcon className={className} />
    default:
      return <DesktopIcon className={className} />
  }
}

function formatLastActive(date: Date): string {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

// ============================================================================
// Session Item Component
// ============================================================================

function SessionItem({
  session,
  onRevoke,
}: {
  session: Session
  onRevoke?: () => void
}) {
  const [isLoading, setIsLoading] = useState(false)

  const handleRevoke = async () => {
    if (!onRevoke) return
    setIsLoading(true)
    try {
      await onRevoke()
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex items-start gap-4 p-4 rounded-xl bg-surface-tertiary/50">
      <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-fg-muted">
        {getDeviceIcon(session.deviceType, 'w-5 h-5')}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-body-sm text-fg font-medium truncate">
            {session.deviceName}
          </p>
          {session.isCurrent && (
            <Badge variant="success" size="sm">Current</Badge>
          )}
        </div>
        <p className="text-body-xs text-fg-muted mt-0.5">
          {session.browser}
        </p>
        <div className="flex items-center gap-3 mt-2 text-label-xs text-fg-muted">
          <span className="flex items-center gap-1">
            <MapPinIcon className="w-3.5 h-3.5" />
            {session.location}
          </span>
          <span>
            Last active: {formatLastActive(session.lastActive)}
          </span>
        </div>
      </div>
      {!session.isCurrent && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRevoke}
          loading={isLoading}
          className="text-fg-muted hover:text-error hover:bg-error-bg"
        >
          Revoke
        </Button>
      )}
    </div>
  )
}

// ============================================================================
// Active Sessions Component
// ============================================================================

export function ActiveSessions({
  sessions,
  onRevokeSession,
  onRevokeAllOther,
  className,
}: ActiveSessionsProps) {
  const [isRevokingAll, setIsRevokingAll] = useState(false)

  const handleRevokeAll = async () => {
    if (!onRevokeAllOther) return
    setIsRevokingAll(true)
    try {
      await onRevokeAllOther()
    } finally {
      setIsRevokingAll(false)
    }
  }

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length

  return (
    <SettingsSection
      title="Active Sessions"
      description="Manage your active sessions across different devices. Revoke access from any device you don't recognize."
      className={className}
      footer={
        otherSessionsCount > 0 ? (
          <div className="flex justify-end">
            <Button
              variant="danger"
              size="sm"
              onClick={handleRevokeAll}
              loading={isRevokingAll}
            >
              Revoke All Other Sessions
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-3">
        {sessions.length === 0 ? (
          <p className="text-body-sm text-fg-muted text-center py-8">
            No active sessions found.
          </p>
        ) : (
          sessions.map((session) => (
            <SessionItem
              key={session.id}
              session={session}
              onRevoke={onRevokeSession ? () => onRevokeSession(session.id) : undefined}
            />
          ))
        )}
      </div>
    </SettingsSection>
  )
}

ActiveSessions.displayName = 'ActiveSessions'

export default ActiveSessions
