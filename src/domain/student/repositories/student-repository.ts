/**
 * Student Repository Interface
 *
 * Defines the contract for Student persistence operations.
 * Implementations will be provided by the infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { Student } from '../aggregates/student'
import { StudentId } from '../value-objects'
import { UserId } from '@/domain/shared/value-objects'
import type { StudentStatusType } from '../value-objects/student-status'
import type { AcademicLevelType } from '../value-objects/academic-level'
import { StudentNotFoundError, StudentPersistenceError } from '../errors'

// Re-export errors for backward compatibility
export { StudentNotFoundError, StudentPersistenceError }

/**
 * Student filter options
 */
export interface StudentFilterOptions {
  status?: StudentStatusType | StudentStatusType[]
  academicLevel?: AcademicLevelType | AcademicLevelType[]
  targetUniversity?: string
  intakeYear?: number
  isVerified?: boolean
  isEnrolled?: boolean
  hasSponsorship?: boolean
  createdAfter?: Date
  createdBefore?: Date
  searchTerm?: string // Search in target university, program
}

/**
 * Student sort options
 */
export interface StudentSortOptions {
  field: 'createdAt' | 'updatedAt' | 'intakeYear' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Paginated result
 */
export interface PaginatedStudents {
  students: Student[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Student statistics
 */
export interface StudentStats {
  total: number
  byStatus: Record<StudentStatusType, number>
  byAcademicLevel: Record<AcademicLevelType, number>
  verified: number
  enrolled: number
  graduated: number
  activeThisMonth: number
  newThisWeek: number
}

/**
 * Student Repository Interface
 */
export interface IStudentRepository {
  /**
   * Find a student by their ID
   */
  findById(id: StudentId): Promise<Result<Student, StudentNotFoundError>>

  /**
   * Find a student by their user ID (StudentId = UserId)
   */
  findByUserId(userId: UserId): Promise<Result<Student, StudentNotFoundError>>

  /**
   * Find students with optional filters
   */
  findMany(options?: {
    filters?: StudentFilterOptions
    sort?: StudentSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedStudents>

  /**
   * Find students by status
   */
  findByStatus(
    status: StudentStatusType,
    options?: {
      sort?: StudentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedStudents>

  /**
   * Find students by target university
   */
  findByUniversity(
    universityId: string,
    options?: {
      sort?: StudentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedStudents>

  /**
   * Check if a student exists by ID
   */
  exists(id: StudentId): Promise<boolean>

  /**
   * Check if a student exists by user ID
   */
  existsByUserId(userId: UserId): Promise<boolean>

  /**
   * Save a new student
   */
  save(student: Student): Promise<Result<void, StudentPersistenceError>>

  /**
   * Update an existing student
   */
  update(student: Student): Promise<Result<void, StudentPersistenceError>>

  /**
   * Delete a student (soft delete)
   */
  delete(id: StudentId): Promise<Result<void, StudentPersistenceError>>

  /**
   * Count students by status
   */
  countByStatus(status: StudentStatusType): Promise<number>

  /**
   * Get comprehensive student statistics
   */
  getStats(): Promise<StudentStats>

  /**
   * Find students pending verification (for admin dashboard)
   */
  findPendingVerification(options?: {
    page?: number
    limit?: number
  }): Promise<PaginatedStudents>

  /**
   * Find students by sponsorship
   */
  findBySponsorshipId(sponsorshipId: string): Promise<Result<Student, StudentNotFoundError>>

  /**
   * Find students by enrollment
   */
  findByEnrollmentId(enrollmentId: string): Promise<Result<Student, StudentNotFoundError>>

  /**
   * Find students who need to complete verification steps
   */
  findNeedingVerification(options?: {
    step?: 'identity' | 'documents' | 'academic' | 'financial'
    page?: number
    limit?: number
  }): Promise<PaginatedStudents>

  /**
   * Get students graduating in a given year
   */
  findByExpectedGraduation(year: number): Promise<Student[]>
}
