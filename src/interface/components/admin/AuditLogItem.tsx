'use client'

/**
 * AuditLogItem Component
 *
 * Security audit log entry for admin security dashboard.
 * Displays event type, actor, target, timestamp, and details.
 */

import { Badge } from '@/interface/components/ui'
import type { Intent } from '@/interface/components/ui/types'

// ============================================================================
// Types
// ============================================================================

export type AuditEventType =
  | 'login'
  | 'login_failed'
  | 'logout'
  | 'password_change'
  | 'role_change'
  | 'user_create'
  | 'user_update'
  | 'user_delete'
  | 'document_upload'
  | 'document_delete'
  | 'verification_approve'
  | 'verification_reject'
  | 'transaction'
  | 'settings_change'
  | 'security_alert'

export type AuditSeverity = 'low' | 'medium' | 'high' | 'critical'

export interface AuditLogItemProps {
  id: string
  eventType: AuditEventType
  severity: AuditSeverity
  actor: {
    id: string
    name: string
    email: string
    role: string
  }
  target?: {
    type: string
    id: string
    name?: string
  }
  description: string
  ipAddress?: string
  userAgent?: string
  timestamp: Date
  metadata?: Record<string, unknown>
  onViewDetails?: () => void
  className?: string
  style?: React.CSSProperties
}

// ============================================================================
// Event Type Configuration
// ============================================================================

const eventTypeConfig: Record<
  AuditEventType,
  { label: string; icon: React.ReactNode; variant: Intent }
> = {
  login: { label: 'Login', icon: <LoginIcon />, variant: 'success' },
  login_failed: { label: 'Failed Login', icon: <LoginFailedIcon />, variant: 'danger' },
  logout: { label: 'Logout', icon: <LogoutIcon />, variant: 'secondary' },
  password_change: { label: 'Password Changed', icon: <KeyIcon />, variant: 'warning' },
  role_change: { label: 'Role Changed', icon: <RoleIcon />, variant: 'warning' },
  user_create: { label: 'User Created', icon: <UserAddIcon />, variant: 'success' },
  user_update: { label: 'User Updated', icon: <UserEditIcon />, variant: 'info' },
  user_delete: { label: 'User Deleted', icon: <UserDeleteIcon />, variant: 'danger' },
  document_upload: { label: 'Document Uploaded', icon: <DocumentIcon />, variant: 'info' },
  document_delete: { label: 'Document Deleted', icon: <DocumentDeleteIcon />, variant: 'danger' },
  verification_approve: { label: 'Verification Approved', icon: <ApproveIcon />, variant: 'success' },
  verification_reject: { label: 'Verification Rejected', icon: <RejectIcon />, variant: 'danger' },
  transaction: { label: 'Transaction', icon: <TransactionIcon />, variant: 'brand' },
  settings_change: { label: 'Settings Changed', icon: <SettingsIcon />, variant: 'warning' },
  security_alert: { label: 'Security Alert', icon: <AlertIcon />, variant: 'danger' },
}

const severityConfig: Record<AuditSeverity, { label: string; variant: Intent }> = {
  low: { label: 'Low', variant: 'secondary' },
  medium: { label: 'Medium', variant: 'info' },
  high: { label: 'High', variant: 'warning' },
  critical: { label: 'Critical', variant: 'danger' },
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatTimestamp(date: Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffSecs < 60) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatTimestamp(date)
}

// ============================================================================
// AuditLogItem Component
// ============================================================================

export function AuditLogItem({
  eventType,
  severity,
  actor,
  target,
  description,
  ipAddress,
  timestamp,
  onViewDetails,
  className = '',
  style,
}: AuditLogItemProps) {
  const eventConfig = eventTypeConfig[eventType]
  const severityInfo = severityConfig[severity]

  return (
    <div
      className={`
        group
        p-4
        bg-surface rounded-lg
        border border-border-light
        hover:border-border-medium
        transition-all duration-200
        ${className}
      `}
      style={style}
    >
      <div className="flex items-start gap-3">
        {/* Event Type Icon */}
        <div
          className={`
            p-2 rounded-lg flex-shrink-0
            ${severity === 'critical' ? 'bg-error-bg text-error animate-pulse' : 'bg-surface-tertiary text-fg-muted'}
          `}
        >
          {eventConfig.icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header with event type and severity */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={eventConfig.variant} size="sm">
              {eventConfig.label}
            </Badge>
            {severity !== 'low' && (
              <Badge variant={severityInfo.variant} size="sm">
                {severityInfo.label}
              </Badge>
            )}
            <span className="text-body-xs text-fg-muted">
              {formatRelativeTime(timestamp)}
            </span>
          </div>

          {/* Description */}
          <p className="text-body-sm text-fg mt-1">{description}</p>

          {/* Actor and Target */}
          <div className="mt-2 flex items-center gap-4 flex-wrap text-body-xs text-fg-muted">
            <span>
              <strong className="text-fg-secondary">Actor:</strong> {actor.name} ({actor.role})
            </span>
            {target && (
              <span>
                <strong className="text-fg-secondary">Target:</strong> {target.type} - {target.name || target.id}
              </span>
            )}
            {ipAddress && (
              <span>
                <strong className="text-fg-secondary">IP:</strong> {ipAddress}
              </span>
            )}
          </div>

          {/* Full timestamp */}
          <p className="text-body-xs text-fg-disabled mt-1">
            {formatTimestamp(timestamp)}
          </p>
        </div>

        {/* View Details Button */}
        {onViewDetails && (
          <button
            type="button"
            onClick={onViewDetails}
            className="
              opacity-0 group-hover:opacity-100
              px-3 py-1.5 text-label-sm text-fg-muted
              hover:text-brand
              transition-all duration-200
            "
          >
            Details
          </button>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function LoginIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
    </svg>
  )
}

function LoginFailedIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
    </svg>
  )
}

function KeyIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
    </svg>
  )
}

function RoleIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function UserAddIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
    </svg>
  )
}

function UserEditIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function UserDeleteIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 10.5h-6m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
    </svg>
  )
}

function DocumentIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function DocumentDeleteIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function ApproveIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function RejectIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function TransactionIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function AlertIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

AuditLogItem.displayName = 'AuditLogItem'

export default AuditLogItem
