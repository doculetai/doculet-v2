/**
 * Sponsorship DTOs
 *
 * Data Transfer Objects for the sponsorship context.
 */

// Sponsorship DTOs
export type {
  SponsorshipDTO,
  SponsorshipSummaryDTO,
  CommitmentDTO,
  SponsorshipStatisticsDTO,
  PaginatedSponsorshipsDTO,
  SponsorProfileDTO,
  SponsoredStudentDTO,
} from './sponsorship-dto'

export {
  getStatusLabel,
  getStatusColor,
  getRelationshipLabel,
  getPeriodLabel,
  formatCurrency,
} from './sponsorship-dto'

// Invitation DTOs
export type {
  InvitationDTO,
  InvitationSummaryDTO,
  PublicInvitationDTO,
  InvitationStatisticsDTO,
  PaginatedInvitationsDTO,
} from './invitation-dto'

export type { SponsorInvitationSummaryDTO } from './sponsor-invitation-dto'

export {
  getInvitationStatusLabel,
  getInvitationStatusColor,
  formatTimeRemaining,
  generateInviteLink,
} from './invitation-dto'

// Attestation DTOs
export type {
  AttestationDTO,
  AttestationSummaryDTO,
  AttestationWithDocumentDTO,
  AttestationStatisticsDTO,
  PaginatedAttestationsDTO,
  AttestationForSigningDTO,
  AttestationReviewQueueDTO,
} from './attestation-dto'

export type { SponsorAttestationSummaryDTO } from './sponsor-attestation-dto'

export {
  getAttestationStatusLabel,
  getAttestationStatusColor,
  getFraudStatusLabel,
  calculateWaitingTime,
  determinePriority,
} from './attestation-dto'
