/**
 * Student Queries Exports
 *
 * All query handlers for the student bounded context.
 */

// Get Student By ID
export {
  GetStudentByIdQuery,
  GetStudentByIdHandler,
  type GetStudentByIdDependencies,
} from './get-student-by-id'

// Get Student By User ID
export {
  GetStudentByUserIdQuery,
  GetStudentByUserIdHandler,
  type GetStudentByUserIdDependencies,
} from './get-student-by-user-id'

// Get Student Documents
export {
  GetStudentDocumentsQuery,
  GetStudentDocumentsHandler,
  type GetStudentDocumentsFilters,
  type GetStudentDocumentsSort,
  type StudentDocumentsResult,
} from './get-student-documents'

// Get Student Sponsors
export {
  GetStudentSponsorsQuery,
  GetStudentSponsorsHandler,
  type GetStudentSponsorsFilters,
  type GetStudentSponsorsSort,
  type StudentSponsorsResult,
} from './get-student-sponsors'

// Get Student Dashboard
export {
  GetStudentDashboardQuery,
  GetStudentDashboardHandler,
  type GetStudentDashboardDependencies,
} from './get-student-dashboard'

// Get Verification Progress
export {
  GetVerificationProgressQuery,
  GetVerificationProgressHandler,
  type GetVerificationProgressDependencies,
} from './get-verification-progress'

// List Students
export {
  ListStudentsQuery,
  ListStudentsHandler,
  type ListStudentsFilters,
  type ListStudentsSortOptions,
  type IStudentQueryRepository,
  type StudentFilterOptions,
  type StudentSortOptions,
} from './list-students'

// Get Student Statistics
export {
  GetStudentStatisticsQuery,
  GetStudentStatisticsHandler,
  createGetStudentStatisticsHandler,
  type IStudentStatisticsRepository,
} from './get-student-statistics'

// Mappers
export {
  // Core mappers
  toStudentDTO,
  toStudentSummaryDTO,
  toStudentDashboardDTO,

  // Profile mappers
  toStudentProfileDTO,
  toAddressDTO,
  toAcademicInfoDTO,

  // Verification mappers
  toVerificationProgressDTO,
  toIdentityVerificationDTO,
  toDocumentVerificationSummaryDTO,
  toBankVerificationSummaryDTO,
  toAttestationVerificationSummaryDTO,
  toTrustScoreDTO,
  toVerificationSummaryDTO,

  // Financial mappers
  toFinancialProfileDTO,
  toBankAccountDTO,
  toFinancialSummaryDTO,

  // Document mappers
  toDocumentsOverviewDTO,
  toDocumentSummaryDTO,

  // Sponsorship mappers
  toSponsorshipsOverviewDTO,
  toSponsorSummaryDTO,

  // Application mappers
  toApplicationsOverviewDTO,

  // Dashboard mappers
  toDashboardStatsDTO,

  // Helper functions
  calculateVerificationProgress,
  determineVerificationTier,
} from './mappers'
