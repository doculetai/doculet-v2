'use client'

/**
 * University Team Management Page
 *
 * Team member management with:
 * - List of team members (name, email, role, status)
 * - Invite new member
 * - Update roles (admin, reviewer, viewer)
 * - Remove members
 * - Pending invitations
 */

import { useState, useMemo, useEffect } from 'react'
import { Button, Badge, Card, Modal, Input } from '@/interface/components/ui'
import {
  useTeamMembers,
  useInviteMember,
  useUpdateMemberRole,
  useRemoveMember,
  useCancelInvitation,
  useResendInvitation,
  type TeamMemberDTO,
  type TeamInvitationDTO,
  type TeamRoleType,
  type TeamMemberStatusType,
} from '@/interface/api/hooks/university'

// Alias types for backward compatibility
type TeamMember = TeamMemberDTO
type TeamInvitation = TeamInvitationDTO
type TeamRole = TeamRoleType
type TeamMemberStatus = TeamMemberStatusType

// ============================================================================
// Constants
// ============================================================================

const roleConfig: Record<TeamRole, { label: string; description: string; variant: 'primary' | 'info' | 'secondary' }> = {
  admin: {
    label: 'Admin',
    description: 'Full access to all features, can manage team members',
    variant: 'primary',
  },
  reviewer: {
    label: 'Reviewer',
    description: 'Can review applications and verify documents',
    variant: 'info',
  },
  viewer: {
    label: 'Viewer',
    description: 'Read-only access to applications and reports',
    variant: 'secondary',
  },
}

const statusConfig: Record<TeamMemberStatus, { label: string; variant: 'success' | 'warning' | 'secondary' }> = {
  active: { label: 'Active', variant: 'success' },
  pending: { label: 'Pending', variant: 'warning' },
  inactive: { label: 'Inactive', variant: 'secondary' },
}

// ============================================================================
// Loading Skeletons
// ============================================================================

function MemberCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div
      className="flex items-center gap-4 p-4 bg-surface rounded-xl border border-border-light animate-pulse"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="w-10 h-10 bg-surface-tertiary rounded-full" />
      <div className="flex-1">
        <div className="h-4 w-32 bg-surface-tertiary rounded mb-2" />
        <div className="h-3 w-48 bg-surface-tertiary rounded" />
      </div>
      <div className="h-6 w-16 bg-surface-tertiary rounded-full" />
      <div className="h-6 w-16 bg-surface-tertiary rounded-full" />
    </div>
  )
}

// ============================================================================
// Error State
// ============================================================================

function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="py-16 text-center">
      <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
        <ExclamationIcon className="w-8 h-8 text-danger" />
      </div>
      <h3 className="text-heading-md text-fg mb-2">Failed to load team</h3>
      <p className="text-body-md text-fg-muted mb-6">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

// ============================================================================
// Member Avatar
// ============================================================================

function MemberAvatar({
  name,
  avatarUrl,
  size = 'md',
}: {
  name?: string
  avatarUrl?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const sizes = {
    sm: 'w-8 h-8 text-label-xs',
    md: 'w-10 h-10 text-label-sm',
    lg: 'w-12 h-12 text-label-md',
  }

  const initials = name
    ? name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?'

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'Team member'}
        className={`${sizes[size]} rounded-full object-cover`}
      />
    )
  }

  return (
    <div
      data-person-avatar
      className={`${sizes[size]} rounded-full bg-brand-primary-subtle text-brand font-medium flex items-center justify-center flex-shrink-0`}
    >
      {initials}
    </div>
  )
}

// ============================================================================
// Team Member Row
// ============================================================================

interface MemberRowProps {
  member: TeamMember
  onUpdateRole: (memberId: string, role: TeamRole) => void
  onRemove: (memberId: string) => void
  isUpdating: boolean
  isRemoving: boolean
}

function MemberRow({
  member,
  onUpdateRole,
  onRemove,
  isUpdating,
  isRemoving,
}: MemberRowProps) {
  const [showRoleMenu, setShowRoleMenu] = useState(false)
  const [showConfirmRemove, setShowConfirmRemove] = useState(false)

  const status = statusConfig[member.status]
  const role = roleConfig[member.role]

  return (
    <>
      <div data-member-row className="flex items-center gap-4 p-4 bg-surface rounded-xl border border-border-light hover:border-border transition-colors animate-fade-up">
        <MemberAvatar name={member.name} avatarUrl={member.avatarUrl} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-label-md text-fg font-medium truncate">
              {member.name || 'Unnamed Member'}
            </span>
            {member.status !== 'active' && (
              <Badge variant={status.variant} size="sm">
                {status.label}
              </Badge>
            )}
          </div>
          <span className="text-body-sm text-fg-muted truncate block">
            {member.email}
          </span>
        </div>

        {/* Role Badge with Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="flex items-center gap-1"
            aria-haspopup="listbox"
            aria-expanded={showRoleMenu}
          >
            <Badge variant={role.variant} size="md">
              {role.label}
              <ChevronDownIcon className="w-3 h-3 ml-1" />
            </Badge>
          </button>

          {showRoleMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowRoleMenu(false)}
              />
              <div
                className="absolute right-0 top-full mt-1 w-56 bg-surface rounded-lg border border-border-light shadow-modal z-20"
                role="listbox"
              >
                {(Object.keys(roleConfig) as TeamRole[]).map((roleKey) => {
                  const roleOption = roleConfig[roleKey]
                  const isSelected = member.role === roleKey

                  return (
                    <button
                      key={roleKey}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        if (!isSelected) {
                          onUpdateRole(member.id, roleKey)
                        }
                        setShowRoleMenu(false)
                      }}
                      disabled={isUpdating}
                      className={`
                        w-full px-3 py-2 text-left hover:bg-surface-hover transition-colors
                        first:rounded-t-lg last:rounded-b-lg
                        ${isSelected ? 'bg-surface-hover' : ''}
                        ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-label-sm text-fg block">
                            {roleOption.label}
                          </span>
                          <span className="text-body-xs text-fg-muted">
                            {roleOption.description}
                          </span>
                        </div>
                        {isSelected && (
                          <CheckIcon className="w-4 h-4 text-brand flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Last Active */}
        <div className="hidden sm:block text-body-xs text-fg-muted w-24 text-right">
          {member.lastActiveAt
            ? formatRelativeTime(new Date(member.lastActiveAt))
            : 'Never'}
        </div>

        {/* Actions */}
        <button
          type="button"
          onClick={() => setShowConfirmRemove(true)}
          className="p-2 text-fg-muted hover:text-error hover:bg-error-bg rounded-lg transition-colors"
          aria-label={`Remove ${member.name || member.email}`}
        >
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Remove Confirmation Modal */}
      <Modal
        isOpen={showConfirmRemove}
        onClose={() => setShowConfirmRemove(false)}
        title="Remove Team Member"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-body-md text-fg-muted">
            Are you sure you want to remove{' '}
            <strong>{member.name || member.email}</strong> from the team? They
            will lose access to all university data.
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setShowConfirmRemove(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onRemove(member.id)
                setShowConfirmRemove(false)
              }}
              loading={isRemoving}
            >
              Remove Member
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

// ============================================================================
// Pending Invitation Row
// ============================================================================

interface InvitationRowProps {
  invitation: TeamInvitation
  onCancel: (id: string) => void
  onResend: (id: string) => void
  isCancelling: boolean
  isResending: boolean
}

function InvitationRow({
  invitation,
  onCancel,
  onResend,
  isCancelling,
  isResending,
}: InvitationRowProps) {
  const role = roleConfig[invitation.role]
  const isExpired = new Date(invitation.expiresAt) < new Date()

  return (
    <div className="flex items-center gap-4 p-4 bg-surface-cream rounded-xl border border-border-light border-dashed animate-fade-up">
      <div className="w-10 h-10 rounded-full bg-surface-tertiary flex items-center justify-center">
        <MailIcon className="w-5 h-5 text-fg-muted" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-label-md text-fg truncate">
            {invitation.email}
          </span>
          <Badge variant="warning" size="sm">
            {isExpired ? 'Expired' : 'Pending'}
          </Badge>
        </div>
        <span className="text-body-xs text-fg-muted">
          Invited {formatRelativeTime(new Date(invitation.invitedAt))}
          {!isExpired && (
            <> - Expires {formatRelativeTime(new Date(invitation.expiresAt))}</>
          )}
        </span>
      </div>

      <Badge variant={role.variant} size="md">
        {role.label}
      </Badge>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onResend(invitation.id)}
          loading={isResending}
          disabled={isCancelling}
        >
          <RefreshIcon className="w-4 h-4 mr-1" />
          Resend
        </Button>
        <button
          type="button"
          onClick={() => onCancel(invitation.id)}
          disabled={isCancelling}
          className="p-2 text-fg-muted hover:text-error hover:bg-error-bg rounded-lg transition-colors disabled:opacity-50"
          aria-label="Cancel invitation"
        >
          <XIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

// ============================================================================
// Invite Member Modal
// ============================================================================

interface InviteMemberModalProps {
  isOpen: boolean
  onClose: () => void
}

function InviteMemberModal({ isOpen, onClose }: InviteMemberModalProps) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<TeamRole>('reviewer')
  const [message, setMessage] = useState('')

  const inviteMemberMutation = useInviteMember()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    try {
      await inviteMemberMutation.mutateAsync({
        email: email.trim(),
        role,
        message: message.trim() || undefined,
      })
      handleClose()
    } catch (err) {
      console.error('Failed to invite member:', err)
    }
  }

  const handleClose = () => {
    setEmail('')
    setRole('reviewer')
    setMessage('')
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Invite Team Member" size="md">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Email */}
        <Input
          label="Email Address"
          type="email"
          placeholder="colleague@university.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {/* Role Selection */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Role <span className="text-error">*</span>
          </label>
          <div className="space-y-2">
            {(Object.keys(roleConfig) as TeamRole[]).map((roleKey) => {
              const roleOption = roleConfig[roleKey]
              const isSelected = role === roleKey

              return (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => setRole(roleKey)}
                  className={`
                    w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-all
                    ${
                      isSelected
                        ? 'border-brand bg-brand-primary-subtle'
                        : 'border-border-light hover:border-border hover:bg-surface-hover'
                    }
                  `}
                >
                  <span
                    className={`
                      w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5
                      ${isSelected ? 'border-brand' : 'border-border'}
                    `}
                  >
                    {isSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                    )}
                  </span>
                  <div>
                    <span className="text-label-sm text-fg block">
                      {roleOption.label}
                    </span>
                    <span className="text-body-xs text-fg-muted">
                      {roleOption.description}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Optional Message */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Personal Message (Optional)
          </label>
          <textarea
            className="w-full px-3 py-2 rounded-lg bg-surface border border-border-light text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
            rows={3}
            placeholder="Add a personal note to the invitation email..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-border-light">
          <Button type="button" variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!email.trim()}
            loading={inviteMemberMutation.isPending}
          >
            <MailIcon className="w-4 h-4 mr-2" />
            Send Invitation
          </Button>
        </div>
      </form>
    </Modal>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const isPast = diffMs > 0
  const absDiffMs = Math.abs(diffMs)

  const diffMins = Math.floor(absDiffMs / (1000 * 60))
  const diffHours = Math.floor(absDiffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(absDiffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return isPast ? `${diffMins}m ago` : `in ${diffMins}m`
  if (diffHours < 24) return isPast ? `${diffHours}h ago` : `in ${diffHours}h`
  if (diffDays < 30) return isPast ? `${diffDays}d ago` : `in ${diffDays}d`
  return date.toLocaleDateString()
}

// ============================================================================
// Team Page Component
// ============================================================================

export default function UniversityTeamPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<TeamRole | 'all'>('all')
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)

  // #region agent log
  useEffect(() => {
    try {
      setTimeout(() => {
        const avatars = document.querySelectorAll('[data-person-avatar]');
        const memberRows = document.querySelectorAll('[data-member-row]');
        avatars.forEach((avatar, i) => {
          const computed = window.getComputedStyle(avatar as Element);
          fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'team/page.tsx:560',message:'Person avatar styles',data:{index:i,width:computed.width,height:computed.height,display:computed.display,backgroundColor:computed.backgroundColor,borderRadius:computed.borderRadius,flexShrink:computed.flexShrink},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
        });
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'team/page.tsx:560',message:'Team page person cards',data:{avatarCount:avatars.length,memberRowCount:memberRows.length,pathname:window.location.pathname},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
      }, 500);
    } catch (e) {
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'team/page.tsx:560',message:'Team page useEffect error',data:{error:String(e)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
    }
  }, []);
  // #endregion

  const { data: teamData, isLoading, error, refetch } = useTeamMembers()
  const updateRoleMutation = useUpdateMemberRole()
  const removeMemberMutation = useRemoveMember()
  const cancelInvitationMutation = useCancelInvitation()
  const resendInvitationMutation = useResendInvitation()

  // Filter members
  const filteredMembers = useMemo(() => {
    if (!teamData) return []
    return teamData.members.filter((member) => {
      const matchesSearch =
        !searchQuery ||
        member.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesRole = roleFilter === 'all' || member.role === roleFilter
      return matchesSearch && matchesRole
    })
  }, [teamData, searchQuery, roleFilter])

  const handleUpdateRole = async (memberId: string, role: TeamRole) => {
    try {
      await updateRoleMutation.mutateAsync({ memberId, role })
    } catch (err) {
      console.error('Failed to update role:', err)
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    try {
      await removeMemberMutation.mutateAsync(memberId)
    } catch (err) {
      console.error('Failed to remove member:', err)
    }
  }

  const handleCancelInvitation = async (invitationId: string) => {
    try {
      await cancelInvitationMutation.mutateAsync(invitationId)
    } catch (err) {
      console.error('Failed to cancel invitation:', err)
    }
  }

  const handleResendInvitation = async (invitationId: string) => {
    try {
      await resendInvitationMutation.mutateAsync(invitationId)
    } catch (err) {
      console.error('Failed to resend invitation:', err)
    }
  }

  // Error state
  if (error && !isLoading) {
    return (
      <ErrorState
        message={(error as Error)?.message ?? 'An error occurred'}
        onRetry={() => void refetch()}
      />
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand to-info rounded-full" />
              <h1 className="text-heading-xl text-fg">Team Management</h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Manage team members and their permissions
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="secondary" size="md">
              {teamData?.members.length ?? 0} members
            </Badge>
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsInviteModalOpen(true)}
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Invite Member
            </Button>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <Card padding="md">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Role Filter */}
            <div className="flex gap-2">
              {(['all', 'admin', 'reviewer', 'viewer'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  className={`
                    px-3 py-1.5 rounded-lg text-label-sm font-medium
                    transition-all duration-150
                    ${
                      roleFilter === role
                        ? 'bg-brand text-white'
                        : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }
                  `}
                >
                  {role === 'all' ? 'All Roles' : roleConfig[role].label}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </section>

      {/* Loading State */}
      {isLoading && (
        <section className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <MemberCardSkeleton key={i} delay={i * 50} />
          ))}
        </section>
      )}

      {/* Team Members */}
      {!isLoading && filteredMembers.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-heading-sm text-fg">
            Team Members ({filteredMembers.length})
          </h2>
          {filteredMembers.map((member, index) => (
            <div
              key={member.id}
              style={{ animationDelay: `${(index + 2) * 50}ms` }}
            >
              <MemberRow
                member={member}
                onUpdateRole={handleUpdateRole}
                onRemove={handleRemoveMember}
                isUpdating={updateRoleMutation.isPending}
                isRemoving={removeMemberMutation.isPending}
              />
            </div>
          ))}
        </section>
      )}

      {/* Pending Invitations */}
      {!isLoading && teamData && teamData.invitations.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-heading-sm text-fg-muted">
            Pending Invitations ({teamData?.invitations.length ?? 0})
          </h2>
          {teamData?.invitations.map((invitation, index) => (
            <div
              key={invitation.id}
              style={{
                animationDelay: `${(index + filteredMembers.length + 2) * 50}ms`,
              }}
            >
              <InvitationRow
                invitation={invitation}
                onCancel={handleCancelInvitation}
                onResend={handleResendInvitation}
                isCancelling={cancelInvitationMutation.isPending}
                isResending={resendInvitationMutation.isPending}
              />
            </div>
          ))}
        </section>
      )}

      {/* Empty State */}
      {!isLoading && filteredMembers.length === 0 && (!teamData || teamData.invitations.length === 0) && (
        <section className="text-center py-12 animate-fade-up">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
            <UsersIcon className="w-8 h-8 text-fg-muted" />
          </div>
          <h3 className="text-heading-md text-fg mb-2">No team members found</h3>
          <p className="text-body-md text-fg-muted mb-6">
            {searchQuery || roleFilter !== 'all'
              ? 'Try adjusting your search or filter criteria'
              : 'Invite your first team member to get started'}
          </p>
          <Button
            variant="primary"
            onClick={() => setIsInviteModalOpen(true)}
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Invite Member
          </Button>
        </section>
      )}

      {/* Invite Modal */}
      <InviteMemberModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
      />
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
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
        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
      />
    </svg>
  )
}

function UsersIcon({ className }: { className?: string }) {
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
        d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
      />
    </svg>
  )
}

function MailIcon({ className }: { className?: string }) {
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
        d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
      />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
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
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
      />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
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
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
      />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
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
        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
      />
    </svg>
  )
}
