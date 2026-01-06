/**
 * Sponsorship Queries
 *
 * Query handlers for sponsorship read operations.
 */

// Mappers
export {
  mapSponsorshipToDTO,
  mapSponsorshipToSummaryDTO,
  mapInvitationToDTO,
  mapInvitationToSummaryDTO,
  mapAttestationToDTO,
  mapAttestationToSummaryDTO,
} from './mappers'

// Sponsorship queries
export { GetSponsorshipByIdQuery, GetSponsorshipByIdHandler } from './get-sponsorship-by-id'
export { GetStudentSponsorshipsQuery, GetStudentSponsorshipsHandler } from './get-student-sponsorships'
export { GetSponsorSponsorshipsQuery, GetSponsorSponsorshipsHandler } from './get-sponsor-sponsorships'

// Invitation queries
export { GetInvitationByTokenQuery, GetInvitationByTokenHandler } from './get-invitation-by-token'
export { GetPendingInvitationsQuery, GetPendingInvitationsHandler } from './get-pending-invitations'
export { GetSponsorInvitationsQuery, GetSponsorInvitationsHandler, type PaginatedSponsorInvitationsDTO } from './get-sponsor-invitations'

// Attestation queries
export { GetAttestationByIdQuery, GetAttestationByIdHandler } from './get-attestation-by-id'
export { GetSponsorshipAttestationsQuery, GetSponsorshipAttestationsHandler } from './get-sponsorship-attestations'
export { GetSponsorAttestationsQuery, GetSponsorAttestationsHandler } from './get-sponsor-attestations'

// Statistics
export { GetSponsorshipStatisticsQuery, GetSponsorshipStatisticsHandler } from './get-sponsorship-statistics'
export type { SponsorshipStatsResponse } from './get-sponsorship-statistics'
export { GetSponsorAnalyticsQuery, GetSponsorAnalyticsHandler, type SponsorAnalyticsDTO, type MonthlySpendingDTO, type StudentActivitySummaryDTO } from './get-sponsor-analytics'
