/**
 * Invitation DTOs
 *
 * Data Transfer Objects for sponsor invitation API responses.
 */

import type { InvitationStatusType } from '@/domain/sponsorship/value-objects/invitation-status'
import type { SponsorRelationshipType } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import type { CommitmentDTO } from './sponsorship-dto'

/**
 * Full invitation details
 */
export interface InvitationDTO {
  id: string
  studentId: string
  studentName: string | null
  sponsorName: string
  sponsorEmail: string
  relationship: SponsorRelationshipType
  relationshipLabel: string

  // Status
  status: InvitationStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'

  // Token (only for pending invitations)
  token: string | null
  inviteLink: string | null

  // Commitment (optional)
  commitment: CommitmentDTO | null

  // Personal message
  message: string | null

  // Timing
  expiresAt: string
  acceptedAt: string | null
  declinedAt: string | null
  createdAt: string

  // Display helpers
  isExpired: boolean
  isPending: boolean
  canResend: boolean
  timeRemaining: string | null
}

/**
 * Summary for list views
 */
export interface InvitationSummaryDTO {
  id: string
  sponsorName: string
  sponsorEmail: string
  relationship: SponsorRelationshipType
  relationshipLabel: string
  status: InvitationStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'
  commitment: CommitmentDTO | null
  expiresAt: string
  isExpired: boolean
  createdAt: string
}

/**
 * Public invitation view (for accept/decline page)
 */
export interface PublicInvitationDTO {
  id: string
  sponsorName: string
  relationship: SponsorRelationshipType
  relationshipLabel: string
  commitment: CommitmentDTO | null
  message: string | null
  expiresAt: string
  isExpired: boolean
  isValid: boolean
  // Student info to show on page
  studentName: string | null
  studentEmail: string | null
}

/**
 * Invitation statistics
 */
export interface InvitationStatisticsDTO {
  total: number
  pending: number
  accepted: number
  declined: number
  expired: number
  acceptanceRate: number

  // By relationship breakdown
  byRelationship: Record<SponsorRelationshipType, number>

  // Recent activity
  recentActivity: {
    sentLast7Days: number
    acceptedLast7Days: number
    expiredLast7Days: number
  }
}

/**
 * Paginated invitations result
 */
export interface PaginatedInvitationsDTO {
  invitations: InvitationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// Helper functions

export function getInvitationStatusLabel(status: InvitationStatusType): string {
  const labels: Record<InvitationStatusType, string> = {
    pending: 'Pending',
    accepted: 'Accepted',
    declined: 'Declined',
    expired: 'Expired',
    cancelled: 'Cancelled',
  }
  return labels[status] || status
}

export function getInvitationStatusColor(
  status: InvitationStatusType
): 'green' | 'gray' | 'yellow' | 'red' | 'blue' {
  const colors: Record<InvitationStatusType, 'green' | 'gray' | 'yellow' | 'red' | 'blue'> = {
    pending: 'yellow',
    accepted: 'green',
    declined: 'gray',
    expired: 'red',
    cancelled: 'gray',
  }
  return colors[status] || 'gray'
}

export function formatTimeRemaining(expiresAt: Date): string | null {
  const now = new Date()
  const diff = expiresAt.getTime() - now.getTime()

  if (diff <= 0) return null

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

  if (days > 0) {
    return `${days} day${days !== 1 ? 's' : ''} remaining`
  }
  if (hours > 0) {
    return `${hours} hour${hours !== 1 ? 's' : ''} remaining`
  }

  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  return `${minutes} minute${minutes !== 1 ? 's' : ''} remaining`
}

export function generateInviteLink(token: string, baseUrl: string): string {
  return `${baseUrl}/invite/${token}`
}
