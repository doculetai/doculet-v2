/**
 * Student Context Application Layer
 *
 * This module exports all commands, queries, and DTOs for the student context.
 * Students are users with the 'student' role who are applying to universities
 * and need to verify their financial status.
 */

// =============================================================================
// Commands
// =============================================================================

export {
  // Create Student
  CreateStudentCommand,
  CreateStudentHandler,
  type AcademicLevelType,
  type StudyModeType,

  // Complete Profile
  CompleteProfileCommand,
  CompleteProfileHandler,

  // Update Academic Info
  UpdateAcademicInfoCommand,
  UpdateAcademicInfoHandler,
  type AcademicInfoUpdates,

  // Add Document
  AddDocumentCommand,
  AddDocumentHandler,
  type StudentDocumentType,

  // Remove Document
  RemoveDocumentCommand,
  RemoveDocumentHandler,

  // Add Sponsor
  AddSponsorCommand,
  AddSponsorHandler,

  // Submit For Verification
  SubmitForVerificationCommand,
  SubmitForVerificationHandler,
} from './commands'

// =============================================================================
// Queries
// =============================================================================

export {
  // Get Student By ID
  GetStudentByIdQuery,
  GetStudentByIdHandler,
  type GetStudentByIdDependencies,

  // Get Student Dashboard
  GetStudentDashboardQuery,
  GetStudentDashboardHandler,
  type GetStudentDashboardDependencies,

  // Get Verification Progress
  GetVerificationProgressQuery,
  GetVerificationProgressHandler,
  type GetVerificationProgressDependencies,

  // List Students
  ListStudentsQuery,
  ListStudentsHandler,
  type ListStudentsFilters,
  type ListStudentsSortOptions,
  type IStudentQueryRepository,
  type StudentFilterOptions,
  type StudentSortOptions,

  // Get Student Statistics
  GetStudentStatisticsQuery,
  GetStudentStatisticsHandler,
  createGetStudentStatisticsHandler,
  type IStudentStatisticsRepository,

  // Mappers
  toStudentDTO,
  toStudentSummaryDTO,
  toStudentDashboardDTO,
  toStudentProfileDTO,
  toAddressDTO,
  toAcademicInfoDTO,
  toVerificationProgressDTO,
  toIdentityVerificationDTO,
  toDocumentVerificationSummaryDTO,
  toBankVerificationSummaryDTO,
  toAttestationVerificationSummaryDTO,
  toTrustScoreDTO,
  toVerificationSummaryDTO,
  toFinancialProfileDTO,
  toBankAccountDTO,
  toFinancialSummaryDTO,
  toDocumentsOverviewDTO,
  toDocumentSummaryDTO,
  toSponsorshipsOverviewDTO,
  toSponsorSummaryDTO,
  toApplicationsOverviewDTO,
  toDashboardStatsDTO,
  calculateVerificationProgress,
  determineVerificationTier,
} from './queries'

// =============================================================================
// DTOs
// =============================================================================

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
} from './dto'

// DTO Helper Functions
export {
  getStatusLabel,
  getStatusColor,
  getVerificationTierInfo,
  getActionItemPriorityColor,
  formatFileSize,
  formatCurrency,
  getRelativeTime,
} from './dto'
