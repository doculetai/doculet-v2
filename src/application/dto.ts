/**
 * Application Layer DTO Barrel Export
 *
 * Central export for all DTOs used in the interface layer.
 * This provides type-safe contracts between frontend and backend.
 */

// Document DTOs
export type {
  DocumentDTO,
  DocumentSummaryDTO,
  DocumentVersionDTO,
  ExtractedDataSummaryDTO,
  DocumentStatusDTO,
  DocumentStatisticsDTO,
  ShareLinkDTO,
  ShareLinkSummaryDTO,
  ShareLinkAccessDTO,
  ShareLinkViewDTO,
} from './document/dto'

// Verification DTOs
export type {
  VerificationDTO,
  VerificationSummaryDTO,
  VerificationResultDTO,
  FraudSignalDTO,
  VerificationStatusDTO,
  VerificationStatisticsDTO,
  PendingReviewDTO,
} from './verification/dto'

// User DTOs
export type { UserDTO, UserProfileDTO, UserSummaryDTO } from './user/dto'

// Identity DTOs
export type {
  IdentityVerificationDTO,
  IdentityVerificationSummaryDTO,
} from './identity/dto'

// Payment DTOs - Wallet
export type {
  WalletDTO,
  WalletSummaryDTO,
  CreditAmountDTO,
  FreeVerificationQuotaDTO,
  CreditReservationDTO,
  WalletStatsDTO,
  PaginatedWalletsDTO,
  BalanceCheckDTO,
  VerificationEligibilityDTO,
} from './payment/dto'

// Payment DTOs - Transactions
export type {
  TransactionDTO,
  TransactionSummaryDTO,
  TransactionStatsDTO,
  DailyTransactionStatsDTO,
  PaginatedTransactionsDTO,
  PaymentInitializationDTO,
} from './payment/dto'

// Payment DTOs - Subscriptions
export type {
  SubscriptionDTO,
  SubscriptionSummaryDTO,
  SubscriptionStatsDTO,
  PlanComparisonDTO,
  PaginatedSubscriptionsDTO,
  AvailablePlanDTO,
} from './payment/dto'

// Payment DTOs - Payments
export type { PaymentDTO, PaymentSummaryDTO } from './payment/dto'

// Payment DTOs - Credits
export type { CreditDTO, CreditSummaryDTO, CreditBalanceDTO } from './payment/dto'

// Payment DTOs - Credit Packages
export type { CreditPackageDTO, CreditPackageSummaryDTO } from './payment/dto'

// Banking DTOs
export type {
  BankAccountDTO,
  BankAccountSummaryDTO,
  BankStatementDTO,
} from './banking/dto'

// Sponsorship DTOs
export type {
  SponsorshipDTO,
  SponsorshipSummaryDTO,
  SponsoredStudentDTO,
} from './sponsorship/dto'

export type { AttestationDTO, AttestationSummaryDTO } from './sponsorship/dto'

export type { InvitationDTO, InvitationSummaryDTO } from './sponsorship/dto'

// University DTOs
export type { EnrollmentDTO, EnrollmentSummaryDTO } from './university/dto'

export type { ProgramDTO, ProgramSummaryDTO } from './university/dto'

export type { ApplicationDTO, ApplicationSummaryDTO } from './university/dto'

// Student DTOs
export type {
  StudentDTO,
  StudentProfileDTO,
  StudentSummaryDTO,
} from './student/dto'

// Notification DTOs
export type { NotificationDTO, NotificationSummaryDTO } from './notification/dto'

// Auth DTOs
export type { SessionDTO, LoginHistoryDTO, TotpStatusDTO } from './auth/dto'

// Audit DTOs
export type { AuditLogDTO, AuditLogSummaryDTO } from './audit/dto'

// Branding DTOs
export type { BrandingConfigDTO } from './branding/dto'

// Settings DTOs
export type { PaymentPreferencesDTO } from './settings/dto'

// Shared DTOs
export type { ApiResponse, PaginatedApiResponse } from './shared/dto'
