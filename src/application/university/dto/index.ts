/**
 * University DTOs
 *
 * Data Transfer Objects for the university context.
 */

// Application DTOs
export type {
  ApplicationDTO,
  ApplicationSummaryDTO,
  IntakeDTO,
  FundingRequirementDTO,
  ApplicationNoteDTO,
  ApplicationStatisticsDTO,
  PaginatedApplicationsDTO,
} from './application-dto'

export {
  getApplicationStatusLabel,
  getApplicationStatusColor,
  formatIntake,
  formatCurrency,
  calculateFundingProgress,
  calculateDaysUntilDeadline,
} from './application-dto'

// Enrollment DTOs
export type {
  EnrollmentDTO,
  EnrollmentSummaryDTO,
  FundingVerificationDTO,
  EnrollmentStatisticsDTO,
  PaginatedEnrollmentsDTO,
} from './enrollment-dto'

export {
  getEnrollmentStatusLabel,
  getEnrollmentStatusColor,
  calculateVerificationCoverage,
} from './enrollment-dto'

// Program DTOs
export type {
  ProgramDTO,
  ProgramSummaryDTO,
  ApplicationDeadlineDTO,
  ProgramSearchResultDTO,
  PaginatedProgramsDTO,
} from './program-dto'

export {
  getProgramTypeLabel,
  formatDeadline,
  getNextOpenDeadline,
} from './program-dto'

// Analytics DTOs
export type {
  UniversityAnalyticsDTO,
} from './analytics-dto'
