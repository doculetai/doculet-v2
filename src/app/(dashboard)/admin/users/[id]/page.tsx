'use client'

/**
 * Admin User Detail Page
 *
 * Detailed view of a user with management actions.
 */

import { useParams, useRouter } from 'next/navigation'
import { Button, Card, CardHeader, CardContent, Badge } from '@/interface/components/ui'
import {
  ArrowLeft,
  Mail,
  Phone,
  Shield,
  User,
  Building2,
  GraduationCap,
  Crown,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Ban,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import { useAdminUser } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type UserRole = 'student' | 'sponsor' | 'university' | 'admin'
type UserStatus = 'active' | 'pending' | 'suspended'

interface UserDetail {
  id: string
  name: string
  email: string
  phone?: string
  role: UserRole
  status: UserStatus
  joinedAt: Date
  lastActive?: Date
  documentsCount: number
  verificationsCount: number
  transactionsCount: number
}

// ============================================================================
// Mock Data
// ============================================================================

const roleConfig = {
  student: { icon: GraduationCap, label: 'Student', color: 'text-brand', bg: 'bg-brand-primary-subtle' },
  sponsor: { icon: User, label: 'Sponsor', color: 'text-brand-gold', bg: 'bg-brand-gold-subtle' },
  university: { icon: Building2, label: 'University', color: 'text-purple-600', bg: 'bg-purple-600/10' },
  admin: { icon: Crown, label: 'Admin', color: 'text-status-error', bg: 'bg-status-error-subtle' },
}

const statusConfig = {
  active: { icon: CheckCircle2, label: 'Active', variant: 'success' as const },
  pending: { icon: Clock, label: 'Pending', variant: 'warning' as const },
  suspended: { icon: Ban, label: 'Suspended', variant: 'danger' as const },
}

// ============================================================================
// Main Component
// ============================================================================

export default function AdminUserDetailPage() {
  const params = useParams()
  const router = useRouter()
  const userId = params.id as string

  // Fetch user details
  const { data: userData, isLoading, error } = useAdminUser(userId)

  // Map API data to component format
  const user: UserDetail | null = userData
    ? {
        id: userData.id,
        name: userData.fullName ?? userData.email.split('@')[0] ?? 'Unknown',
        email: userData.email,
        phone: userData.phone ?? undefined,
        role: userData.role as UserRole,
        status: (userData.isSuspended
          ? 'suspended'
          : userData.isActive
            ? 'active'
            : 'pending') as UserStatus,
        joinedAt: new Date(userData.createdAt),
        lastActive: userData.lastLoginAt ? new Date(userData.lastLoginAt) : undefined,
        documentsCount: 0, // TODO: Fetch from separate query
        verificationsCount: 0, // TODO: Fetch from separate query
        transactionsCount: 0, // TODO: Fetch from separate query
      }
    : null

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error || !user) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </div>
        <Card className="border-status-error">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-status-error">
              <AlertTriangle className="w-5 h-5" />
              <p className="text-body-sm">User not found</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const role = roleConfig[user.role]
  const status = statusConfig[user.status]
  const RoleIcon = role.icon
  const StatusIcon = status.icon

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">{user.name}</h1>
          <p className="text-body-md text-fg-muted">User Management</p>
        </div>
      </div>

      {/* User Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center', role.bg)}>
                <RoleIcon className={cn('w-6 h-6', role.color)} />
              </div>
              <div>
                <h2 className="text-heading-md font-semibold text-fg">{user.name}</h2>
                <p className="text-body-sm text-fg-muted">{user.email}</p>
              </div>
            </div>
            <Badge variant={status.variant} className="flex items-center gap-1">
              <StatusIcon className="w-3 h-3" />
              {status.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="text-body-xs text-fg-muted">Email</span>
              <div className="flex items-center gap-2 mt-1">
                <Mail className="w-4 h-4 text-fg-muted" />
                <p className="text-body-sm font-medium text-fg">{user.email}</p>
              </div>
            </div>
            {user.phone && (
              <div>
                <span className="text-body-xs text-fg-muted">Phone</span>
                <div className="flex items-center gap-2 mt-1">
                  <Phone className="w-4 h-4 text-fg-muted" />
                  <p className="text-body-sm font-medium text-fg">{user.phone}</p>
                </div>
              </div>
            )}
            <div>
              <span className="text-body-xs text-fg-muted">Role</span>
              <p className="text-body-sm font-medium text-fg">{role.label}</p>
            </div>
            <div>
              <span className="text-body-xs text-fg-muted">Joined</span>
              <p className="text-body-sm font-medium text-fg">
                {formatDistanceToNow(user.joinedAt, { addSuffix: true })}
              </p>
            </div>
            {user.lastActive && (
              <div>
                <span className="text-body-xs text-fg-muted">Last Active</span>
                <p className="text-body-sm font-medium text-fg">
                  {formatDistanceToNow(user.lastActive, { addSuffix: true })}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Shield className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Documents</p>
                <p className="text-heading-md font-semibold text-fg">{user.documentsCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Verifications</p>
                <p className="text-heading-md font-semibold text-fg">{user.verificationsCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Shield className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Transactions</p>
                <p className="text-heading-md font-semibold text-fg">{user.transactionsCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Actions</h2>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            {user.status === 'active' ? (
              <Button variant="outline" className="flex items-center gap-2">
                <Ban className="w-4 h-4" />
                Suspend User
              </Button>
            ) : (
              <Button variant="outline" className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Activate User
              </Button>
            )}
            <Button variant="outline" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Reset Password
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

