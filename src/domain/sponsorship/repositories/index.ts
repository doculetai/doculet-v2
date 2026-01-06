/**
 * Sponsorship Repository Interfaces
 *
 * Exports all repository interfaces from the sponsorship bounded context.
 * Note: Error classes are exported from ../errors for consistency.
 */

// Sponsorship Repository
export {
  type ISponsorshipRepository,
  type SponsorshipFilterOptions,
  type SponsorshipSortOptions,
  type PaginatedSponsorships,
} from './sponsorship-repository'

// Invitation Repository
export {
  type ISponsorInvitationRepository,
  type InvitationFilterOptions,
  type InvitationSortOptions,
  type PaginatedInvitations,
} from './invitation-repository'

// Attestation Repository
export {
  type IAttestationRepository,
  type AttestationFilterOptions,
  type AttestationSortOptions,
  type PaginatedAttestations,
} from './attestation-repository'

// Disbursement Repository
export {
  type IDisbursementRepository,
  type DisbursementFilterOptions,
  type DisbursementSortOptions,
  type DisbursementData,
  type PaginatedDisbursements,
  type DisbursementStatusType,
  type DisbursementPurposeType,
  type DisbursementRecipientType,
  DisbursementNotFoundError,
  DisbursementPersistenceError,
} from './disbursement-repository'
