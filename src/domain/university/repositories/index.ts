/**
 * University Repository Interfaces
 *
 * Exports all repository interfaces from the university bounded context.
 * Note: Error classes are exported from ../errors for consistency.
 */

// Application Repository
export {
  type IApplicationRepository,
  type ApplicationFilterOptions,
  type ApplicationSortOptions,
  type PaginatedApplications,
  type ApplicationStats,
} from './application-repository'

// Program Repository
export {
  type IProgramRepository,
  type ProgramFilterOptions,
  type ProgramSortOptions,
  type PaginatedPrograms,
} from './program-repository'

// Enrollment Repository
export {
  type IEnrollmentRepository,
  type EnrollmentFilterOptions,
  type EnrollmentSortOptions,
  type PaginatedEnrollments,
  type EnrollmentStats,
} from './enrollment-repository'
