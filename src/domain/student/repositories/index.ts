/**
 * Student Repositories
 *
 * Exports repository interfaces and related types.
 */

export {
  type IStudentRepository,
  type StudentFilterOptions,
  type StudentSortOptions,
  type PaginatedStudents,
  type StudentStats,
  // Re-export error classes for backward compatibility
  StudentNotFoundError,
  StudentPersistenceError,
} from './student-repository'
