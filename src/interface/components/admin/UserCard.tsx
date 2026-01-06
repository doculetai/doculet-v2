'use client'

/**
 * UserCard Component
 *
 * Displays user information with role badge for admin user management.
 * Shows user avatar, name, email, role, and status.
 */

import Image from 'next/image'
import { Badge } from '@/interface/components/ui'
import type { Intent } from '@/interface/components/ui/types'

// ============================================================================
// Types
// ============================================================================

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin'
export type UserStatus = 'active' | 'inactive' | 'suspended' | 'pending'

export interface UserCardProps {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  avatarUrl?: string
  initials?: string
  joinedAt?: Date
  lastActive?: Date
  onView?: () => void
  onEdit?: () => void
  onToggleStatus?: () => void
  className?: string
  style?: React.CSSProperties
}

// ============================================================================
// Role Badge Configuration
// ============================================================================

const roleConfig: Record<UserRole, { label: string; variant: Intent }> = {
  student: { label: 'Student', variant: 'info' },
  sponsor: { label: 'Sponsor', variant: 'brand' },
  university: { label: 'University', variant: 'primary' },
  admin: { label: 'Admin', variant: 'warning' },
}

const statusConfig: Record<UserStatus, { label: string; variant: Intent }> = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'secondary' },
  suspended: { label: 'Suspended', variant: 'danger' },
  pending: { label: 'Pending', variant: 'warning' },
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

// ============================================================================
// UserCard Component
// ============================================================================

export function UserCard({
  name,
  email,
  role,
  status,
  avatarUrl,
  initials,
  joinedAt,
  lastActive,
  onView,
  onEdit,
  onToggleStatus,
  className = '',
  style,
}: UserCardProps) {
  const displayInitials = initials || getInitials(name)
  const roleInfo = roleConfig[role]
  const statusInfo = statusConfig[status]

  return (
    <div
      className={`
        bg-surface rounded-xl
        border border-border-light
        shadow-card hover:shadow-card-hover
        transition-all duration-200
        overflow-hidden
        ${className}
      `}
      style={style}
    >
      <div className="p-4">
        {/* User Info Header */}
        <div className="flex items-start gap-3">
          {/* Avatar */}
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={name}
              width={48}
              height={48}
              className="w-12 h-12 rounded-full object-cover"
              unoptimized
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-brand-primary-subtle flex items-center justify-center">
              <span className="text-label-md text-brand font-semibold">
                {displayInitials}
              </span>
            </div>
          )}

          {/* Name and Email */}
          <div className="flex-1 min-w-0">
            <h3 className="text-label-md text-fg font-medium truncate">
              {name}
            </h3>
            <p className="text-body-sm text-fg-muted truncate">{email}</p>
          </div>

          {/* Status Badge */}
          <Badge variant={statusInfo.variant} size="sm" dot>
            {statusInfo.label}
          </Badge>
        </div>

        {/* Role and Dates */}
        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <Badge variant={roleInfo.variant} size="sm">
            {roleInfo.label}
          </Badge>

          {joinedAt && (
            <span className="text-body-xs text-fg-muted">
              Joined {formatDate(joinedAt)}
            </span>
          )}

          {lastActive && (
            <span className="text-body-xs text-fg-muted">
              Active {formatRelativeTime(lastActive)}
            </span>
          )}
        </div>
      </div>

      {/* Actions Footer */}
      {(onView || onEdit || onToggleStatus) && (
        <div className="px-4 py-3 bg-surface-cream border-t border-border-light flex items-center justify-end gap-2">
          {onView && (
            <button
              type="button"
              onClick={onView}
              className="px-3 py-1.5 text-label-sm text-fg-muted hover:text-brand transition-colors"
            >
              View
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="px-3 py-1.5 text-label-sm text-fg-muted hover:text-brand transition-colors"
            >
              Edit
            </button>
          )}
          {onToggleStatus && (
            <button
              type="button"
              onClick={onToggleStatus}
              className={`
                px-3 py-1.5 text-label-sm transition-colors
                ${status === 'active' ? 'text-warning hover:text-error' : 'text-success hover:text-success'}
              `}
            >
              {status === 'active' ? 'Deactivate' : 'Activate'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

UserCard.displayName = 'UserCard'

export default UserCard
