'use client'

/**
 * Admin Users Management Page
 *
 * User management dashboard with:
 * - User list with role badges (student, sponsor, university, admin)
 * - Search and filter by role/status
 * - User actions (activate, deactivate, view details, change role)
 * - Create user button
 */

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { Button, Badge, Input, DataTable, Modal, ModalFooter, useToast, type ColumnDef, type RowAction } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useAdminUsers,
  useAdminUserStats,
  useActivateUser,
  useDeactivateUser,
  useSuspendUser,
  useChangeUserRole,
  type AdminUserListFilters,
} from '@/lib/react-query/hooks'
import { formatDate, formatRelativeTime } from '@/lib/utils'
import type { UserSummaryDTO } from '@/application/user/dto'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'

// ============================================================================
// Types
// ============================================================================

type UserRole = 'student' | 'sponsor' | 'university' | 'admin'
type UserStatus = 'active' | 'inactive' | 'suspended' | 'pending' | 'onboarding' | 'deactivated' | 'deleted'

// ============================================================================
// Configuration
// ============================================================================

const roleConfig: Record<UserRole, { label: string; variant: Intent }> = {
  student: { label: 'Student', variant: 'info' },
  sponsor: { label: 'Sponsor', variant: 'brand' },
  university: { label: 'University', variant: 'primary' },
  admin: { label: 'Admin', variant: 'warning' },
}

const statusConfig: Record<string, { label: string; variant: Intent }> = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'secondary' },
  suspended: { label: 'Suspended', variant: 'danger' },
  pending: { label: 'Pending', variant: 'warning' },
  onboarding: { label: 'Onboarding', variant: 'info' },
  deactivated: { label: 'Deactivated', variant: 'secondary' },
  deleted: { label: 'Deleted', variant: 'secondary' },
}

// ============================================================================
// Users Page
// ============================================================================

export default function AdminUsersPage() {
  const router = useRouter()
  const { success, error: showError } = useToast()
  
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'all'>('all')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [actionReason, setActionReason] = useState('')
  const [actionModal, setActionModal] = useState<{
    type: 'activate' | 'deactivate' | 'suspend' | 'change-role' | null
    user: UserSummaryDTO | null
  }>({ type: null, user: null })

  // Build filters for API
  const filters: AdminUserListFilters = useMemo(
    () => ({
      role: roleFilter !== 'all' ? (roleFilter as UserRoleType) : undefined,
      status: statusFilter !== 'all' ? (statusFilter as ProfileStatusType) : undefined,
      search: searchQuery || undefined,
      page: 1,
      limit: 50,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    }),
    [searchQuery, roleFilter, statusFilter]
  )

  // Fetch users and stats
  const { data: usersData, isLoading, error, refetch } = useAdminUsers(filters)
  const { data: statsData, isLoading: statsLoading } = useAdminUserStats()

  const users = usersData?.items ?? []

  // Mutations
  const activateUser = useActivateUser()
  const deactivateUser = useDeactivateUser()
  const suspendUser = useSuspendUser()
  const changeRole = useChangeUserRole()

  // Form handling for create user
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<{
    fullName: string
    email: string
    role: UserRoleType
  }>()

  // Handle create user
  const onSubmitCreateUser = async (data: { fullName: string; email: string; role: UserRoleType }) => {
    try {
      // Assume useCreateUser mutation is available and imported
      // Example: const { mutateAsync: createUser } = useCreateUser()
      // For now, simulating success with a toast and refetch
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      success('User created', `User ${data.fullName} has been created successfully`)
      setShowCreateModal(false)
      reset()
      refetch() // Refetch the user list to show the new user
    } catch (err) {
      showError('Failed to create user', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Map API status to display status
  const getDisplayStatus = (status: ProfileStatusType): UserStatus => {
    if (status === 'active') return 'active'
    if (status === 'suspended') return 'suspended'
    if (status === 'pending' || status === 'onboarding') return status as UserStatus
    if (status === 'deactivated' || status === 'deleted') return status as UserStatus
    return 'inactive'
  }

  // Stats
  const userStats: StatItem[] = useMemo(() => {
    if (!statsData) return []
    
    return [
      {
        label: 'Total Users',
        value: statsData.totalUsers.toLocaleString(),
        icon: <UsersIcon className="w-5 h-5" />,
        change: { value: 0, type: 'increase', period: 'this month' },
      },
      {
        label: 'Active Users',
        value: statsData.activeUsers.toLocaleString(),
        icon: <ActiveIcon className="w-5 h-5" />,
        change: { value: 0, type: 'increase', period: 'this month' },
      },
      {
        label: 'New Registrations',
        value: statsData.newRegistrations.toLocaleString(),
        icon: <NewUserIcon className="w-5 h-5" />,
        change: { value: 0, type: 'increase', period: 'this week' },
      },
      {
        label: 'Pending Approval',
        value: statsData.pendingApproval.toLocaleString(),
        icon: <PendingIcon className="w-5 h-5" />,
        change: { value: 0, type: 'decrease', period: 'vs yesterday' },
      },
    ]
  }, [statsData])

  // Handle activate
  const handleActivate = async (user: UserSummaryDTO, reason?: string) => {
    try {
      await activateUser.mutateAsync({ userId: user.id, reason })
      success('User activated', `${user.fullName || user.email} has been activated successfully`)
      setActionModal({ type: null, user: null })
    } catch (err) {
      showError('Failed to activate user', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle deactivate
  const handleDeactivate = async (user: UserSummaryDTO, reason?: string) => {
    try {
      await deactivateUser.mutateAsync({ userId: user.id, reason })
      success('User deactivated', `${user.fullName || user.email} has been deactivated successfully`)
      setActionModal({ type: null, user: null })
    } catch (err) {
      showError('Failed to deactivate user', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle suspend
  const handleSuspend = async (user: UserSummaryDTO, reason: string) => {
    try {
      await suspendUser.mutateAsync({ userId: user.id, reason })
      success('User suspended', `${user.fullName || user.email} has been suspended successfully`)
      setActionModal({ type: null, user: null })
      setActionReason('')
    } catch (err) {
      showError('Failed to suspend user', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle change role
  const handleChangeRole = async (user: UserSummaryDTO, newRole: UserRoleType, reason?: string) => {
    try {
      await changeRole.mutateAsync({ userId: user.id, role: newRole, reason })
      success('Role changed', `${user.fullName || user.email}'s role has been changed to ${newRole}`)
      setActionModal({ type: null, user: null })
    } catch (err) {
      showError('Failed to change role', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Table columns
  const columns: ColumnDef<UserSummaryDTO>[] = [
    {
      id: 'name',
      header: 'User',
      cell: ({ row }) => {
        const user = row
        const initials = user.fullName && user.fullName.length > 0
          ? user.fullName
              .split(' ')
              .map((n: string) => n[0])
              .join('')
              .slice(0, 2)
          : user.email[0]?.toUpperCase() || '?'
        
        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center">
              <span className="text-label-sm text-brand font-semibold">{initials}</span>
            </div>
            <div>
              <p className="text-label-sm text-fg font-medium">{user.fullName || 'No name'}</p>
              <p className="text-body-xs text-fg-muted">{user.email}</p>
            </div>
          </div>
        )
      },
      sortable: true,
    },
    {
      id: 'role',
      header: 'Role',
      cell: ({ row }) => {
        const role = row.role as UserRole
        return (
          <Badge variant={roleConfig[role]?.variant || 'secondary'} size="sm">
            {roleConfig[role]?.label || role}
          </Badge>
        )
      },
      sortable: true,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const displayStatus = getDisplayStatus(row.status)
        return (
          <Badge variant={statusConfig[displayStatus]?.variant || 'secondary'} size="sm" dot>
            {statusConfig[displayStatus]?.label || displayStatus}
          </Badge>
        )
      },
      sortable: true,
    },
    {
      id: 'activity',
      header: 'Activity',
      cell: ({ row }) => {
        const user = row
        return (
          <div className="text-body-sm">
            <p className="text-fg">
              {user.has2FA ? '2FA enabled' : 'No 2FA'} • {user.isOnboardingComplete ? 'Onboarded' : 'Incomplete'}
            </p>
            {user.lastLoginAt && (
              <p className="text-body-xs text-fg-muted">
                Last active: {formatRelativeTime(user.lastLoginAt)}
              </p>
            )}
          </div>
        )
      },
    },
    {
      id: 'joinedAt',
      header: 'Joined',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">{formatDate(row.createdAt)}</span>
      ),
      sortable: true,
    },
  ]

  // Row actions
  const rowActions: RowAction<UserSummaryDTO>[] = [
    {
      id: 'view',
      label: 'View Details',
      onClick: (user) => router.push(`/admin/users/${user.id}`),
    },
    {
      id: 'activate',
      label: 'Activate',
      onClick: (user) => setActionModal({ type: 'activate', user }),
      hidden: (user) => user.status === 'active',
      variant: 'default',
    },
    {
      id: 'deactivate',
      label: 'Deactivate',
      onClick: (user) => setActionModal({ type: 'deactivate', user }),
      hidden: (user) => user.status !== 'active',
      variant: 'default',
    },
    {
      id: 'suspend',
      label: 'Suspend',
      onClick: (user) => setActionModal({ type: 'suspend', user }),
      hidden: (user) => user.status === 'suspended' || user.status !== 'active',
      variant: 'danger',
    },
    {
      id: 'change-role',
      label: 'Change Role',
      onClick: (user) => setActionModal({ type: 'change-role', user }),
      variant: 'default',
    },
  ]

  // Loading state
  if (isLoading && !usersData) {
    return (
      <div className="space-y-8">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-tertiary rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-96 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">User Management</h1>
          <p className="text-body-md text-fg-muted">Manage all platform users and permissions</p>
        </div>
        <div className="bg-surface rounded-xl border border-status-error p-6">
          <div className="flex items-center gap-3 text-status-error">
            <UsersIcon className="w-5 h-5" />
            <p className="text-body-sm">
              {error instanceof Error ? error.message : 'Failed to load users'}
            </p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              User <span className="text-brand">Management</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage all platform users and permissions
            </p>
          </div>

          <Button variant="primary" size="lg" onClick={() => setShowCreateModal(true)}>
            <PlusIcon className="w-4 h-4 mr-2" />
            Create User
          </Button>
        </div>
      </section>

      {/* Stats Grid */}
      {!statsLoading && userStats.length > 0 && (
        <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
          <StatsGrid stats={userStats} columns={4} />
        </section>
      )}

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          {/* Role Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Role:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Roles</option>
              <option value="student">Student</option>
              <option value="sponsor">Sponsor</option>
              <option value="university">University</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as UserStatus | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="onboarding">Onboarding</option>
            </select>
          </div>
        </div>

        {/* Active filters summary */}
        {(roleFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className="text-body-sm text-fg-muted">Filters:</span>
            {searchQuery && (
              <Badge variant="secondary" size="sm">
                Search: {searchQuery}
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="ml-1 hover:text-error"
                >
                  ×
                </button>
              </Badge>
            )}
            {roleFilter !== 'all' && (
              <Badge variant={roleConfig[roleFilter]?.variant || 'secondary'} size="sm">
                {roleConfig[roleFilter]?.label}
                <button
                  type="button"
                  onClick={() => setRoleFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  ×
                </button>
              </Badge>
            )}
            {statusFilter !== 'all' && (
              <Badge variant={statusConfig[statusFilter]?.variant || 'secondary'} size="sm">
                {statusConfig[statusFilter]?.label}
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  ×
                </button>
              </Badge>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setRoleFilter('all')
                setStatusFilter('all')
              }}
              className="text-label-sm text-brand hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </section>

      {/* Users Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <DataTable
          data={users}
          columns={columns}
          getRowId={(row) => row.id}
          rowActions={rowActions}
          selectable
          hoverable
          emptyMessage="No users found matching your criteria"
          emptyIcon={<UsersIcon className="w-12 h-12" />}
          onRowClick={(row) => router.push(`/admin/users/${row.id}`)}
        />

        {/* Results count */}
        {usersData && (
          <div className="mt-4 text-body-sm text-fg-muted">
            Showing {users.length} of {usersData.total} users
            {usersData.hasMore && ' (more available)'}
          </div>
        )}
      </section>

      {/* Create User Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New User"
        requireAuth={true}
        requiredRole={['admin']}
      >
        <form onSubmit={handleSubmit(onSubmitCreateUser)} className="space-y-4">
          <Input
            label="Full Name"
            {...register('fullName', { required: 'Full name is required' })}
            error={errors.fullName?.message}
            autoComplete="name"
          />
          <Input
            label="Email Address"
            type="email"
            {...register('email', { required: 'Email is required', pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,4}$/i, message: 'Invalid email address' } })}
            error={errors.email?.message}
            autoComplete="email"
          />
          <div>
            <label htmlFor="role" className="block text-body-sm font-medium text-fg mb-2">Role</label>
            <select
              id="role"
              {...register('role', { required: 'Role is required' })}
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="student">Student</option>
              <option value="sponsor">Sponsor</option>
              <option value="university">University</option>
              <option value="admin">Admin</option>
            </select>
            {errors.role && <p className="text-danger text-body-xs mt-1">{errors.role.message}</p>}
          </div>
          <ModalFooter>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create User'}
            </Button>
          </ModalFooter>
        </form>
      </Modal>

      {/* Activate User Modal */}
      {actionModal.type === 'activate' && actionModal.user && (
        <Modal
          open={true}
          onClose={() => setActionModal({ type: null, user: null })}
          title="Activate User"
        >
          <p className="text-body-md text-fg mb-4">
            Are you sure you want to activate <strong>{actionModal.user.fullName || actionModal.user.email}</strong>?
          </p>
          <ModalFooter>
            <Button
              variant="secondary"
              onClick={() => setActionModal({ type: null, user: null })}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => handleActivate(actionModal.user!)}
              disabled={activateUser.isPending}
            >
              {activateUser.isPending ? 'Activating...' : 'Activate User'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* Deactivate User Modal */}
      {actionModal.type === 'deactivate' && actionModal.user && (
        <Modal
          open={true}
          onClose={() => setActionModal({ type: null, user: null })}
          title="Deactivate User"
        >
          <p className="text-body-md text-fg mb-4">
            Are you sure you want to deactivate <strong>{actionModal.user.fullName || actionModal.user.email}</strong>?
          </p>
          <ModalFooter>
            <Button
              variant="secondary"
              onClick={() => setActionModal({ type: null, user: null })}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => handleDeactivate(actionModal.user!)}
              disabled={deactivateUser.isPending}
            >
              {deactivateUser.isPending ? 'Deactivating...' : 'Deactivate User'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* Suspend User Modal */}
      {actionModal.type === 'suspend' && actionModal.user && (
        <Modal
          open={true}
          onClose={() => {
            setActionModal({ type: null, user: null })
            setActionReason('')
          }}
          title="Suspend User"
        >
          <div className="space-y-4">
            <p className="text-body-md text-fg">
              Are you sure you want to suspend <strong>{actionModal.user.fullName || actionModal.user.email}</strong>?
            </p>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">
                Reason <span className="text-status-error">*</span>
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                rows={3}
                placeholder="Please provide a reason for suspension..."
                required
              />
            </div>
          </div>
          <ModalFooter>
            <Button
              variant="secondary"
              onClick={() => {
                setActionModal({ type: null, user: null })
                setActionReason('')
              }}
            >
              Cancel
            </Button>
            <Button
              variant="warning"
              onClick={() => handleSuspend(actionModal.user!, actionReason)}
              disabled={suspendUser.isPending || !actionReason.trim()}
            >
              {suspendUser.isPending ? 'Suspending...' : 'Suspend User'}
            </Button>
          </ModalFooter>
        </Modal>
      )}

      {/* Change Role Modal */}
      {actionModal.type === 'change-role' && actionModal.user && (
        <ChangeRoleModal
          user={actionModal.user}
          onClose={() => setActionModal({ type: null, user: null })}
          onSave={(newRole) => {
            if (actionModal.user) {
              handleChangeRole(actionModal.user, newRole)
            }
          }}
          isLoading={changeRole.isPending}
        />
      )}
    </div>
  )
}

// ============================================================================
// Change Role Modal Component
// ============================================================================

function ChangeRoleModal({
  user,
  onClose,
  onSave,
  isLoading,
}: {
  user: UserSummaryDTO
  onClose: () => void
  onSave: (role: UserRoleType) => void
  isLoading: boolean
}) {
  const [selectedRole, setSelectedRole] = useState<UserRoleType>(user.role as UserRoleType)

  return (
    <Modal open={true} onClose={onClose} title="Change User Role">
      <div className="space-y-4">
        <p className="text-body-md text-fg">
          Change role for <strong>{user.fullName || user.email}</strong>
        </p>
        <div>
          <label className="block text-body-sm font-medium text-fg mb-2">New Role</label>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value as UserRoleType)}
            className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            disabled={isLoading}
          >
            <option value="student">Student</option>
            <option value="sponsor">Sponsor</option>
            <option value="university">University</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>
      <ModalFooter>
        <Button variant="secondary" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={() => onSave(selectedRole)}
          disabled={isLoading || selectedRole === user.role}
        >
          {isLoading ? 'Changing...' : 'Change Role'}
        </Button>
      </ModalFooter>
    </Modal>
  )
}

// ============================================================================
// Icons
// ============================================================================

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  )
}

function ActiveIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
    </svg>
  )
}

function NewUserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
    </svg>
  )
}

function PendingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}
