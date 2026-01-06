/**
 * Sponsor Invitation DTOs
 *
 * Data Transfer Objects for sponsor invitation views that include student information.
 */

import type { InvitationStatusType } from '@/domain/sponsorship/value-objects/invitation-status'
import type { SponsorRelationshipType } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import type { CommitmentDTO } from './sponsorship-dto'

/**
 * Invitation summary with student information for sponsor views
 */
export interface SponsorInvitationSummaryDTO {
  // Invitation info
  id: string
  studentId: string
  studentName: string
  studentEmail: string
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

  // Credits allocated (derived from commitment)
  creditsAllocated: number
}

