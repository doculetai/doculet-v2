/**
 * Student DTO Exports
 *
 * All data transfer objects for the student bounded context.
 */

export type {
  // Core Student DTOs
  StudentDTO,
  StudentSummaryDTO,
  StudentDashboardDTO,

  // Profile DTOs
  StudentProfileDTO,
  AddressDTO,
  AcademicInfoDTO,

  // Verification DTOs
  VerificationProgressDTO,
  VerificationTierDTO,
  VerificationStepDTO,
  IdentityVerificationDTO,
  DocumentVerificationSummaryDTO,
  DocumentTypeRequirementDTO,
  BankVerificationSummaryDTO,
  AttestationVerificationSummaryDTO,
  TrustScoreDTO,
  TrustScoreBreakdownDTO,
  VerificationSummaryDTO,

  // Financial DTOs
  FinancialProfileDTO,
  FinancialSummaryDTO,
  BankAccountDTO,
  FundingSourceDTO,
  TargetFundingDTO,
  EstimatedCostDTO,
  FundingSufficiencyDTO,
  MonthlyFundingDTO,

  // Sponsorship DTOs
  SponsorshipOverviewSummaryDTO,
  SponsorshipsOverviewDTO,
  SponsorSummaryDTO,
  SponsorshipActivityDTO,

  // Document DTOs
  DocumentsOverviewDTO,
  DocumentSummaryDTO,
  DocumentsByTypeDTO,
  StorageUsageDTO,

  // Application DTOs
  ApplicationsOverviewDTO,
  ApplicationSummaryDTO,
  ApplicationStatusType,
  ApplicationHistoryDTO,
  ApplicationDetailDTO,
  ApplicationTimelineItemDTO,
  ApplicationDocumentDTO,
  ApplicationRequirementDTO,
  ApplicationHistorySummaryDTO,

  // Action Items & Activity
  ActionItemDTO,
  ActionItemType,
  ActivityItemDTO,
  ActivityActorDTO,

  // Dashboard Stats
  DashboardStatsDTO,

  // Admin Statistics
  StudentStatisticsDTO,
  StudentTrendDTO,
  TopUniversityDTO,

  // Pagination
  PaginatedStudentsDTO,

  // Common Types
  StatusColor,
} from './student-dto'

// Helper functions
export {
  getStatusLabel,
  getStatusColor,
  getVerificationTierInfo,
  getActionItemPriorityColor,
  formatFileSize,
  formatCurrency,
  getRelativeTime,
} from './student-dto'
