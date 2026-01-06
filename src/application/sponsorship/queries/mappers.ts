/**
 * Sponsorship Query Mappers
 *
 * Functions to map domain entities to DTOs.
 */

import { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'
import { SponsorInvitation } from '@/domain/sponsorship/aggregates/sponsor-invitation'
import { Attestation } from '@/domain/sponsorship/aggregates/attestation'
import type {
  SponsorshipDTO,
  SponsorshipSummaryDTO,
  CommitmentDTO,
} from '../dto/sponsorship-dto'
import {
  getStatusLabel,
  getStatusColor,
  getRelationshipLabel,
  getPeriodLabel,
  formatCurrency,
} from '../dto/sponsorship-dto'
import type {
  InvitationDTO,
  InvitationSummaryDTO,
} from '../dto/invitation-dto'
import {
  getInvitationStatusLabel,
  getInvitationStatusColor,
  formatTimeRemaining,
  generateInviteLink,
} from '../dto/invitation-dto'
import type {
  AttestationDTO,
  AttestationSummaryDTO,
} from '../dto/attestation-dto'
import {
  getAttestationStatusLabel,
  getAttestationStatusColor,
  getFraudStatusLabel,
} from '../dto/attestation-dto'

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://doculet.com'

/**
 * Map Sponsorship to full DTO
 */
export function mapSponsorshipToDTO(sponsorship: Sponsorship): SponsorshipDTO {
  const commitment = sponsorship.commitment
    ? mapCommitmentToDTO(sponsorship.commitment)
    : null

  return {
    id: sponsorship.id.value,
    studentId: sponsorship.studentId.value,
    sponsorId: sponsorship.sponsorId.value,
    relationship: sponsorship.relationship.value,
    relationshipLabel: getRelationshipLabel(sponsorship.relationship.value),
    status: sponsorship.status.value,
    statusLabel: getStatusLabel(sponsorship.status.value),
    statusColor: getStatusColor(sponsorship.status.value),
    commitment,
    fraudStatus: sponsorship.fraudStatus.value,
    isFlagged: sponsorship.isFlagged,
    invitationId: sponsorship.invitationId,
    notes: sponsorship.notes,
    createdAt: sponsorship.auditInfo.createdAt.toISOString(),
    updatedAt: sponsorship.auditInfo.updatedAt.toISOString(),
    isActive: sponsorship.isActive,
    canTerminate: sponsorship.isActive,
    canCreateAttestation: sponsorship.isActive && !sponsorship.isFlagged,
  }
}

/**
 * Map Sponsorship to summary DTO
 */
export function mapSponsorshipToSummaryDTO(sponsorship: Sponsorship): SponsorshipSummaryDTO {
  const commitment = sponsorship.commitment
    ? mapCommitmentToDTO(sponsorship.commitment)
    : null

  return {
    id: sponsorship.id.value,
    studentId: sponsorship.studentId.value,
    sponsorId: sponsorship.sponsorId.value,
    relationship: sponsorship.relationship.value,
    relationshipLabel: getRelationshipLabel(sponsorship.relationship.value),
    status: sponsorship.status.value,
    statusLabel: getStatusLabel(sponsorship.status.value),
    statusColor: getStatusColor(sponsorship.status.value),
    commitment,
    isFlagged: sponsorship.isFlagged,
    createdAt: sponsorship.auditInfo.createdAt.toISOString(),
    isActive: sponsorship.isActive,
  }
}

/**
 * Map commitment to DTO
 */
function mapCommitmentToDTO(commitment: { amountCents: number; currency: string; period: string }): CommitmentDTO {
  const period = commitment.period as 'one_time' | 'monthly' | 'semester' | 'annual'
  const formatted = formatCurrency(commitment.amountCents, commitment.currency)

  return {
    amountCents: commitment.amountCents,
    currency: commitment.currency,
    period,
    periodLabel: getPeriodLabel(period),
    formatted,
    formattedWithPeriod: period === 'one_time' ? formatted : `${formatted}/${getPeriodLabel(period).toLowerCase()}`,
  }
}

/**
 * Map SponsorInvitation to full DTO
 */
export function mapInvitationToDTO(invitation: SponsorInvitation, studentName?: string | null): InvitationDTO {
  const commitment = invitation.commitment
    ? mapCommitmentToDTO(invitation.commitment)
    : null

  const isPending = invitation.isPending
  const isExpired = invitation.isExpired

  return {
    id: invitation.id.value,
    studentId: invitation.studentId.value,
    studentName: studentName ?? null,
    sponsorName: invitation.sponsorName ?? '',
    sponsorEmail: invitation.sponsorEmail.value,
    relationship: invitation.relationship.value,
    relationshipLabel: getRelationshipLabel(invitation.relationship.value),
    status: invitation.status.value,
    statusLabel: getInvitationStatusLabel(invitation.status.value),
    statusColor: getInvitationStatusColor(invitation.status.value),
    token: isPending ? invitation.token.value : null,
    inviteLink: isPending ? generateInviteLink(invitation.token.value, BASE_URL) : null,
    commitment,
    message: invitation.message,
    expiresAt: invitation.expiresAt.toISOString(),
    acceptedAt: invitation.acceptedAt?.toISOString() ?? null,
    declinedAt: invitation.declinedAt?.toISOString() ?? null,
    createdAt: invitation.createdAt.toISOString(),
    isExpired,
    isPending,
    canResend: isPending || isExpired,
    timeRemaining: isPending && !isExpired ? formatTimeRemaining(invitation.expiresAt) : null,
  }
}

/**
 * Map SponsorInvitation to summary DTO
 */
export function mapInvitationToSummaryDTO(invitation: SponsorInvitation): InvitationSummaryDTO {
  const commitment = invitation.commitment
    ? mapCommitmentToDTO(invitation.commitment)
    : null

  return {
    id: invitation.id.value,
    sponsorName: invitation.sponsorName ?? '',
    sponsorEmail: invitation.sponsorEmail.value,
    relationship: invitation.relationship.value,
    relationshipLabel: getRelationshipLabel(invitation.relationship.value),
    status: invitation.status.value,
    statusLabel: getInvitationStatusLabel(invitation.status.value),
    statusColor: getInvitationStatusColor(invitation.status.value),
    commitment,
    expiresAt: invitation.expiresAt.toISOString(),
    isExpired: invitation.isExpired,
    createdAt: invitation.createdAt.toISOString(),
  }
}

/**
 * Map Attestation to full DTO
 */
export function mapAttestationToDTO(attestation: Attestation): AttestationDTO {
  const needsReview = attestation.isSigned && attestation.isFlagged && !attestation.isApproved && !attestation.isRejected

  return {
    id: attestation.id.value,
    sponsorshipId: attestation.sponsorshipId.value,
    documentId: attestation.documentId,
    sponsorId: attestation.sponsorId.value,
    studentId: attestation.studentId.value,
    status: attestation.status.value,
    statusLabel: getAttestationStatusLabel(attestation.status.value),
    statusColor: getAttestationStatusColor(attestation.status.value),
    fraudStatus: attestation.fraudStatus.value,
    fraudStatusLabel: getFraudStatusLabel(attestation.fraudStatus.value),
    isFlagged: attestation.isFlagged,
    flagReasons: [...attestation.flagReasons],
    signedAt: attestation.signedAt?.toISOString() ?? null,
    signatureType: attestation.signatureType,
    signatureData: attestation.signatureData,
    ipAddress: attestation.ipAddress,
    isSigned: attestation.isSigned,
    reviewedBy: attestation.reviewedBy,
    reviewedAt: attestation.reviewedAt?.toISOString() ?? null,
    reviewNotes: attestation.reviewNotes,
    isReviewed: attestation.isApproved || attestation.isRejected,
    expiresAt: attestation.expiresAt?.toISOString() ?? null,
    isExpired: attestation.isExpired,
    isValid: attestation.isApproved && !attestation.isExpired,
    createdAt: attestation.createdAt.toISOString(),
    updatedAt: attestation.updatedAt.toISOString(),
    canSign: !attestation.isSigned && !attestation.isExpired,
    canApprove: attestation.isSigned && !attestation.isApproved && !attestation.isRejected,
    canReject: attestation.isSigned && !attestation.isApproved && !attestation.isRejected,
    needsReview,
  }
}

/**
 * Map Attestation to summary DTO
 */
export function mapAttestationToSummaryDTO(attestation: Attestation): AttestationSummaryDTO {
  const needsReview = attestation.isSigned && attestation.isFlagged && !attestation.isApproved && !attestation.isRejected

  return {
    id: attestation.id.value,
    sponsorshipId: attestation.sponsorshipId.value,
    documentId: attestation.documentId,
    status: attestation.status.value,
    statusLabel: getAttestationStatusLabel(attestation.status.value),
    statusColor: getAttestationStatusColor(attestation.status.value),
    fraudStatus: attestation.fraudStatus.value,
    isFlagged: attestation.isFlagged,
    isSigned: attestation.isSigned,
    signedAt: attestation.signedAt?.toISOString() ?? null,
    expiresAt: attestation.expiresAt.toISOString(),
    createdAt: attestation.createdAt.toISOString(),
    needsReview,
  }
}
