/**
 * Invitation Mapper
 *
 * Maps between SponsorInvitation aggregate and Supabase invitations table.
 */

import { createHash } from 'crypto'
import { SponsorInvitation } from '@/domain/sponsorship/aggregates/sponsor-invitation'
import { InvitationId } from '@/domain/sponsorship/value-objects/invitation-id'
import { InvitationToken } from '@/domain/sponsorship/value-objects/invitation-token'
import { InvitationStatus } from '@/domain/sponsorship/value-objects/invitation-status'
import { SponsorRelationship } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Email } from '@/domain/shared/value-objects/email'
import { Result } from '@/domain/shared/types'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

/**
 * Compute SHA-256 hash of a token for secure storage
 */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/**
 * Database row type for sponsor_invitations table
 * Matches the actual Supabase schema from database.types.ts
 */
export interface InvitationPersistenceData {
  id: string
  student_id: string
  sponsor_email: string
  sponsor_name: string | null
  token: string
  token_hash: string
  proposed_relationship: string | null
  status: string
  personal_message: string | null
  expires_at: string
  send_count: number
  sent_at: string | null
  last_sent_at: string | null
  responded_at: string | null
  decline_reason: string | null
  resultant_sponsorship_id: string | null
  created_at: string
  updated_at: string
  version: number
}

/**
 * Mapper for SponsorInvitation aggregate
 */
export class InvitationMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: InvitationPersistenceData): SponsorInvitation | null {
    // Create invitation ID
    const id = InvitationId.fromTrusted(row.id)

    // Create user ID
    const studentId = UserId.fromString(row.student_id)

    // Create email
    const emailResult = Email.create(row.sponsor_email)
    if (!Result.isOk(emailResult)) {
      console.error('Failed to create Email:', emailResult.error.message)
      return null
    }

    // Create token
    const tokenResult = InvitationToken.fromString(row.token)
    if (!Result.isOk(tokenResult)) {
      console.error('Failed to create InvitationToken:', tokenResult.error.message)
      return null
    }

    // Create relationship (use 'other' as default if not specified)
    const relationshipResult = SponsorRelationship.create(row.proposed_relationship || 'other')
    if (!Result.isOk(relationshipResult)) {
      console.error('Failed to create SponsorRelationship:', relationshipResult.error.message)
      return null
    }

    // Create status
    const statusResult = InvitationStatus.create(row.status)
    if (!Result.isOk(statusResult)) {
      console.error('Failed to create InvitationStatus:', statusResult.error.message)
      return null
    }

    // Build audit info (DB doesn't have created_by/updated_by, use student_id as default)
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.student_id,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.student_id,
    }

    // Determine acceptedBy from status - if accepted and has resultant_sponsorship_id,
    // we don't have the accepter's ID in the DB, so use null
    const isAccepted = row.status === 'accepted'

    // Reconstitute aggregate
    return SponsorInvitation.reconstitute({
      id,
      studentId,
      sponsorEmail: emailResult.value,
      sponsorName: row.sponsor_name,
      token: tokenResult.value,
      relationship: relationshipResult.value,
      status: statusResult.value,
      message: row.personal_message,
      expiresAt: new Date(row.expires_at),
      resendCount: row.send_count,
      lastResentAt: row.last_sent_at ? new Date(row.last_sent_at) : null,
      acceptedBy: isAccepted ? null : null, // DB doesn't store who accepted
      acceptedAt: isAccepted && row.responded_at ? new Date(row.responded_at) : null,
      sponsorshipId: row.resultant_sponsorship_id,
      auditInfo,
      version: row.version || 0,
    })
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(invitation: SponsorInvitation): Omit<InvitationPersistenceData, 'created_at' | 'updated_at' | 'version'> {
    return {
      id: invitation.id.value,
      student_id: invitation.studentId.value,
      sponsor_email: invitation.sponsorEmail.value,
      sponsor_name: invitation.sponsorName,
      token: invitation.token.value,
      token_hash: hashToken(invitation.token.value),
      proposed_relationship: invitation.relationship.value,
      status: invitation.status.value,
      personal_message: invitation.message,
      expires_at: invitation.expiresAt.toISOString(),
      send_count: invitation.resendCount,
      sent_at: invitation.resendCount > 0 || invitation.status.value !== 'pending'
        ? new Date().toISOString()
        : null,
      last_sent_at: invitation.lastResentAt?.toISOString() ?? null,
      responded_at: invitation.acceptedAt?.toISOString() ?? null,
      decline_reason: null, // Set when declining
      resultant_sponsorship_id: invitation.sponsorshipId,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   */
  static toUpdate(invitation: SponsorInvitation): Partial<InvitationPersistenceData> {
    return {
      status: invitation.status.value,
      expires_at: invitation.expiresAt.toISOString(),
      send_count: invitation.resendCount,
      last_sent_at: invitation.lastResentAt?.toISOString() ?? null,
      responded_at: invitation.acceptedAt?.toISOString() ?? null,
      resultant_sponsorship_id: invitation.sponsorshipId,
    }
  }
}
