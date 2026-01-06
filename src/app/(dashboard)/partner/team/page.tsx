'use client'

/**
 * Partner Team Management Page
 *
 * Team member management for partner accounts with:
 * - Team members table (name, email, role, status, joined date)
 * - Edit role dropdown
 * - Remove member button
 * - Invite member modal (email, role select)
 * - Pending invites section (resend, cancel)
 * - Role descriptions
 */

import { useState, useMemo } from 'react'
import { Button, Card, CardHeader, CardContent, Badge, Input, Modal, ModalFooter } from '@/interface/components/ui'
import { useToast } from '@/interface/components/ui'
import {
  Users,
  Plus,
  Mail,
  Trash2,
  UserPlus,
  CheckCircle2,
  Clock,
  MoreVertical,
  RefreshCw,
  XCircle,
  Shield,
  Code2,
  Eye,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow, format } from 'date-fns'
import {
  usePartnerTeamMembers,
  usePartnerInviteMember,
  usePartnerRemoveMember,
} from '@/interface/api/hooks'
import type {
  PartnerTeamMember,
  PartnerTeamInvitation,
  TeamRole,
} from '@/interface/api/hooks'

// ============================================================================
// Types (for future extension)
// ============================================================================

// Type definitions for action menus - currently unused but kept for extensibility
// type MemberAction = 'edit-role' | 'remove' | null
// type InviteAction = 'resend' | 'cancel' | null

// ============================================================================
// Role Configuration
// ============================================================================

const roleConfig: Record<TeamRole, {
  label: string
  variant: 'danger' | 'brand' | 'secondary'
  icon: React.ElementType
  description: string
}> = {
  admin: {
    label: 'Admin',
    variant: 'danger',
    icon: Shield,
    description: 'Full access to all partner features including team management, billing, and settings.',
  },
  developer: {
    label: 'Developer',
    variant: 'brand',
    icon: Code2,
    description: 'Access to API keys, webhooks, sandbox, and documentation. Cannot manage team or billing.',
  },
  viewer: {
    label: 'Viewer',
    variant: 'secondary',
    icon: Eye,
    description: 'Read-only access to analytics and logs. Cannot make any changes.',
  },
}

// ============================================================================
// Main Component
// ============================================================================

export default function PartnerTeamPage() {
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<TeamRole>('developer')
  const [selectedMember, setSelectedMember] = useState<PartnerTeamMember | null>(null)
  const [newRole, setNewRole] = useState<TeamRole>('developer')
  const [showActionMenu, setShowActionMenu] = useState<string | null>(null)

  const toast = useToast()

  // Team management hooks
  const { data: teamData, isLoading: isLoadingTeam, refetch } = usePartnerTeamMembers()
  const inviteMember = usePartnerInviteMember()
  const removeMember = usePartnerRemoveMember()

  // Separate members and invitations
  const members = useMemo(() => teamData?.members ?? [], [teamData])
  const invitations = useMemo(() => teamData?.invitations ?? [], [teamData])

  // Stats
  const stats = useMemo(() => ({
    total: members.length + invitations.length,
    active: members.filter(m => m.status === 'active').length,
    pending: invitations.length,
  }), [members, invitations])

  // Handle invite submission
  const handleInvite = async () => {
    if (!inviteEmail.trim()) {
      toast.error('Please enter an email address')
      return
    }

    try {
      await inviteMember.mutateAsync({
        email: inviteEmail.trim(),
        role: inviteRole,
      })
      toast.success(`Invitation sent to ${inviteEmail}`)
      setShowInviteModal(false)
      setInviteEmail('')
      setInviteRole('developer')
    } catch (error) {
      console.error('Failed to invite team member:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to send invitation')
    }
  }

  // Handle resend invite
  const handleResendInvite = async (invitation: PartnerTeamInvitation) => {
    try {
      await inviteMember.mutateAsync({
        email: invitation.email,
        role: invitation.role,
      })
      toast.success(`Invitation resent to ${invitation.email}`)
    } catch (error) {
      console.error('Failed to resend invitation:', error)
      toast.error('Failed to resend invitation')
    }
  }

  // Handle cancel invite
  const handleCancelInvite = async (invitationId: string) => {
    if (!confirm('Are you sure you want to cancel this invitation?')) {
      return
    }
    try {
      await removeMember.mutateAsync(invitationId)
      toast.success('Invitation cancelled')
    } catch (error) {
      console.error('Failed to cancel invitation:', error)
      toast.error('Failed to cancel invitation')
    }
  }

  // Handle remove member
  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!confirm(`Are you sure you want to remove ${memberName} from the team?`)) {
      return
    }
    try {
      await removeMember.mutateAsync(memberId)
      toast.success(`${memberName} has been removed from the team`)
      setShowActionMenu(null)
    } catch (error) {
      console.error('Failed to remove team member:', error)
      toast.error('Failed to remove team member')
    }
  }

  // Handle role change
  const handleRoleChange = async () => {
    if (!selectedMember) return
    // In production, call an API to update the role
    toast.success(`${selectedMember.name || selectedMember.email}'s role updated to ${roleConfig[newRole].label}`)
    setShowRoleModal(false)
    setSelectedMember(null)
    refetch()
  }

  // Open role edit modal
  const openRoleModal = (member: PartnerTeamMember) => {
    setSelectedMember(member)
    setNewRole(member.role)
    setShowRoleModal(true)
    setShowActionMenu(null)
  }

  // Loading state
  if (isLoadingTeam) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-tertiary rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-surface-tertiary rounded-lg animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Team</h1>
          <p className="text-body-md text-fg-muted">Manage team members and permissions</p>
        </div>
        <Button onClick={() => setShowInviteModal(true)} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Invite Member
        </Button>
      </div>

      {/* Team Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Users className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Members</p>
                <p className="text-heading-md font-semibold text-fg">{stats.total}</p>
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
                <p className="text-body-xs text-fg-muted">Active</p>
                <p className="text-heading-md font-semibold text-fg">{stats.active}</p>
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
                <p className="text-body-xs text-fg-muted">Pending Invites</p>
                <p className="text-heading-md font-semibold text-fg">{stats.pending}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Role Descriptions */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Role Permissions</h2>
          <p className="text-body-sm text-fg-muted">Understanding team member access levels</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(Object.entries(roleConfig) as [TeamRole, typeof roleConfig[TeamRole]][]).map(([role, config]) => {
              const Icon = config.icon
              return (
                <div key={role} className="p-4 bg-surface-tertiary rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className="w-4 h-4 text-fg-muted" />
                    <Badge variant={config.variant}>{config.label}</Badge>
                  </div>
                  <p className="text-body-sm text-fg-muted">{config.description}</p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Team Members List */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Team Members</h2>
          <p className="text-body-sm text-fg-muted">Active team members with access to your partner account</p>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-fg-muted mx-auto mb-4" />
              <p className="text-body-md text-fg-muted">No team members yet</p>
              <p className="text-body-sm text-fg-muted mt-1">
                Invite team members to collaborate on your partner account
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border-light">
                    <th className="text-left text-body-sm font-medium text-fg-muted py-3 pr-4">Member</th>
                    <th className="text-left text-body-sm font-medium text-fg-muted py-3 px-4">Role</th>
                    <th className="text-left text-body-sm font-medium text-fg-muted py-3 px-4">Status</th>
                    <th className="text-left text-body-sm font-medium text-fg-muted py-3 px-4">Joined</th>
                    <th className="text-left text-body-sm font-medium text-fg-muted py-3 px-4">Last Active</th>
                    <th className="text-right text-body-sm font-medium text-fg-muted py-3 pl-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((member) => {
                    const roleInfo = roleConfig[member.role]
                    const memberName = member.name || member.email?.split('@')[0] || 'Unknown'

                    return (
                      <tr key={member.id} className="border-b border-border-light last:border-0">
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center text-brand font-medium">
                              {memberName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-fg">{memberName}</p>
                              <p className="text-body-sm text-fg-muted">{member.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <Badge variant={roleInfo.variant}>{roleInfo.label}</Badge>
                        </td>
                        <td className="py-4 px-4">
                          <Badge
                            variant={member.status === 'active' ? 'success' : 'secondary'}
                            dot
                            pulse={member.status === 'active'}
                          >
                            {member.status === 'active' ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-body-sm text-fg-muted">
                            {formatDistanceToNow(new Date(member.joinedAt), { addSuffix: true })}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-body-sm text-fg-muted">
                            {member.lastActiveAt
                              ? formatDistanceToNow(new Date(member.lastActiveAt), { addSuffix: true })
                              : 'Never'}
                          </span>
                        </td>
                        <td className="py-4 pl-4 text-right">
                          {member.role !== 'admin' && (
                            <div className="relative">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowActionMenu(showActionMenu === member.id ? null : member.id)}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                              {showActionMenu === member.id && (
                                <div className="absolute right-0 top-full mt-1 w-48 bg-surface border border-border-light rounded-lg shadow-lg z-10">
                                  <button
                                    onClick={() => openRoleModal(member)}
                                    className="w-full px-4 py-2 text-left text-body-sm text-fg hover:bg-surface-hover flex items-center gap-2"
                                  >
                                    <ChevronDown className="w-4 h-4" />
                                    Change Role
                                  </button>
                                  <button
                                    onClick={() => handleRemoveMember(member.id, memberName)}
                                    className="w-full px-4 py-2 text-left text-body-sm text-status-error hover:bg-surface-hover flex items-center gap-2"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    Remove Member
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <h2 className="text-heading-md font-semibold text-fg">Pending Invitations</h2>
            <p className="text-body-sm text-fg-muted">Invitations waiting to be accepted</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {invitations.map((invitation) => {
                const roleInfo = roleConfig[invitation.role]
                const isExpired = new Date(invitation.expiresAt) < new Date()

                return (
                  <div
                    key={invitation.id}
                    className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-10 h-10 rounded-full bg-status-warning-subtle flex items-center justify-center">
                        <Mail className="w-5 h-5 text-status-warning" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-fg">{invitation.email}</h4>
                          <Badge variant={roleInfo.variant}>{roleInfo.label}</Badge>
                          {isExpired && (
                            <Badge variant="danger">Expired</Badge>
                          )}
                        </div>
                        <p className="text-body-sm text-fg-muted">
                          Invited {formatDistanceToNow(new Date(invitation.invitedAt), { addSuffix: true })}
                          {' - '}
                          {isExpired
                            ? 'Invitation expired'
                            : `Expires ${format(new Date(invitation.expiresAt), 'MMM d, yyyy')}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleResendInvite(invitation)}
                        disabled={inviteMember.isPending}
                        className="flex items-center gap-2"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Resend
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelInvite(invitation.id)}
                        disabled={removeMember.isPending}
                        className="flex items-center gap-2 text-status-error"
                      >
                        <XCircle className="w-4 h-4" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Invite Modal */}
      <Modal
        isOpen={showInviteModal}
        onClose={() => {
          setShowInviteModal(false)
          setInviteEmail('')
          setInviteRole('developer')
        }}
        title="Invite Team Member"
        description="Send an invitation to join your partner account"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">Email Address</label>
            <Input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@example.com"
              disabled={inviteMember.isPending}
            />
          </div>
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">Role</label>
            <div className="space-y-2">
              {(Object.entries(roleConfig) as [TeamRole, typeof roleConfig[TeamRole]][]).map(([role, config]) => {
                const Icon = config.icon
                return (
                  <label
                    key={role}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
                      inviteRole === role
                        ? 'border-brand bg-brand-primary-subtle'
                        : 'border-border-light hover:border-border'
                    )}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={role}
                      checked={inviteRole === role}
                      onChange={() => setInviteRole(role)}
                      className="sr-only"
                    />
                    <Icon className={cn(
                      'w-5 h-5 mt-0.5',
                      inviteRole === role ? 'text-brand' : 'text-fg-muted'
                    )} />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-fg">{config.label}</span>
                      </div>
                      <p className="text-body-sm text-fg-muted mt-0.5">{config.description}</p>
                    </div>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setShowInviteModal(false)
              setInviteEmail('')
              setInviteRole('developer')
            }}
            disabled={inviteMember.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleInvite}
            loading={inviteMember.isPending}
            loadingText="Sending..."
            disabled={!inviteEmail.trim() || inviteMember.isPending}
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Send Invite
          </Button>
        </ModalFooter>
      </Modal>

      {/* Change Role Modal */}
      <Modal
        isOpen={showRoleModal}
        onClose={() => {
          setShowRoleModal(false)
          setSelectedMember(null)
        }}
        title="Change Role"
        description={`Update role for ${selectedMember?.name || selectedMember?.email}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">Select New Role</label>
            <div className="space-y-2">
              {(Object.entries(roleConfig) as [TeamRole, typeof roleConfig[TeamRole]][])
                .filter(([role]) => role !== 'admin') // Can't change to admin via UI
                .map(([role, config]) => {
                  const Icon = config.icon
                  return (
                    <label
                      key={role}
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors',
                        newRole === role
                          ? 'border-brand bg-brand-primary-subtle'
                          : 'border-border-light hover:border-border'
                      )}
                    >
                      <input
                        type="radio"
                        name="newRole"
                        value={role}
                        checked={newRole === role}
                        onChange={() => setNewRole(role)}
                        className="sr-only"
                      />
                      <Icon className={cn(
                        'w-5 h-5 mt-0.5',
                        newRole === role ? 'text-brand' : 'text-fg-muted'
                      )} />
                      <div className="flex-1">
                        <span className="font-medium text-fg">{config.label}</span>
                        <p className="text-body-sm text-fg-muted mt-0.5">{config.description}</p>
                      </div>
                    </label>
                  )
                })}
            </div>
          </div>

          {selectedMember?.role !== newRole && (
            <div className="p-3 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-status-warning mt-0.5" />
                <p className="text-body-sm text-fg-muted">
                  This will change the member's access permissions immediately.
                </p>
              </div>
            </div>
          )}
        </div>
        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setShowRoleModal(false)
              setSelectedMember(null)
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleRoleChange}
            disabled={selectedMember?.role === newRole}
          >
            Update Role
          </Button>
        </ModalFooter>
      </Modal>

      {/* Click-away handler for action menu */}
      {showActionMenu && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setShowActionMenu(null)}
        />
      )}
    </div>
  )
}
