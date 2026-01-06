/**
 * University Queries
 *
 * Query handlers for the University context.
 */

// Application Queries
export { GetApplicationByIdQuery, GetApplicationByIdHandler } from './get-application-by-id'
export { GetStudentApplicationsQuery, GetStudentApplicationsHandler } from './get-student-applications'
export type { GetStudentApplicationsFilters, GetStudentApplicationsSort } from './get-student-applications'
export { GetProgramApplicationsQuery, GetProgramApplicationsHandler } from './get-program-applications'
export type { GetProgramApplicationsFilters, GetProgramApplicationsSort } from './get-program-applications'

// Program Queries
export { GetProgramByIdQuery, GetProgramByIdHandler } from './get-program-by-id'
export { GetProgramsQuery, GetProgramsHandler } from './get-programs'
export type { GetProgramsFilters, GetProgramsSort } from './get-programs'

// Enrollment Queries
export { GetEnrollmentByIdQuery, GetEnrollmentByIdHandler } from './get-enrollment-by-id'
export { GetStudentEnrollmentsQuery, GetStudentEnrollmentsHandler } from './get-student-enrollments';
export { GetUniversityAnalyticsQuery, GetUniversityAnalyticsHandler } from './get-university-analytics';
export { GetApplicationsQuery, GetApplicationsHandler } from './get-applications';
export type { GetApplicationsFilters, GetApplicationsSort } from './get-applications';

// Mappers
export {
  mapApplicationToDTO,
  mapApplicationToSummaryDTO,
  mapProgramToDTO,
  mapProgramToSummaryDTO,
  mapEnrollmentToDTO,
  mapEnrollmentToSummaryDTO,
} from './mappers'
