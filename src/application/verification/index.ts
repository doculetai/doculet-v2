/**
 * Verification Context Application Layer
 *
 * This module exports all commands, queries, DTOs, and mappers for the verification context.
 */

// Commands
export {
  StartVerificationCommand,
  StartVerificationHandler,
  RecordVerificationResultCommand,
  RecordVerificationResultHandler,
  RecordFraudSignalCommand,
  RecordFraudSignalHandler,
  CalculateTrustScoreCommand,
  CalculateTrustScoreHandler,
  CompleteVerificationCommand,
  CompleteVerificationHandler,
  RejectVerificationCommand,
  RejectVerificationHandler,
  ExpireVerificationCommand,
  ExpireVerificationHandler,
  BatchExpireVerificationsCommand,
  BatchExpireVerificationsHandler,
  RequestManualReviewCommand,
  RequestManualReviewHandler,
  ApproveSponsorVerificationCommand,
  ApproveSponsorVerificationHandler,
  RejectSponsorVerificationCommand,
  RejectSponsorVerificationHandler,
  GenerateCombinedCertificateCommand,
  GenerateCombinedCertificateHandler,
} from './commands'

// Queries
export {
  GetVerificationByIdQuery,
  GetVerificationByIdHandler,
  GetDocumentVerificationsQuery,
  GetDocumentVerificationsHandler,
  GetUserVerificationsQuery,
  GetUserVerificationsHandler,
  GetVerificationStatusQuery,
  GetVerificationStatusHandler,
  GetPendingReviewsQuery,
  GetPendingReviewsHandler,
  GetVerificationStatisticsQuery,
  GetVerificationStatisticsHandler,
  GetFraudSignalsQuery,
  GetFraudSignalsHandler,
  GetCombinedVerificationQuery,
  GetCombinedVerificationHandler,
  type StatisticsTimeRange,
  type FraudSignalFilters,
  type GetCombinedVerificationOptions,
  type UserVerificationsResponse,
} from './queries'

// DTOs
export type {
  VerificationDTO,
  VerificationSummaryDTO,
  VerificationResultDTO,
  FraudSignalDTO,
  VerificationStatusDTO,
  VerificationStatisticsDTO,
  PendingReviewDTO,
} from './dto'

// Mappers
export {
  VerificationMapper,
  verificationMapper,
  VerificationSummaryMapper,
  verificationSummaryMapper,
  VerificationStatusMapper,
  verificationStatusMapper,
  VerificationResultMapper,
  verificationResultMapper,
  FraudSignalMapper,
  fraudSignalMapper,
} from './mappers'
