/**
 * Enrollment Repository Interface
 *
 * Defines the contract for Enrollment persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Enrollment } from '../aggregates/enrollment'
import { EnrollmentId } from '../value-objects/enrollment-id'
import { ApplicationId } from '../value-objects/application-id'
import { UniversityId } from '../value-objects/university-id'
import { ProgramId } from '../value-objects/program-id'
import type { EnrollmentStatusType } from '../value-objects/enrollment-status'

export interface EnrollmentFilterOptions {
  studentId?: string
  universityId?: string
  programId?: string
  intake?: string
  status?: EnrollmentStatusType | EnrollmentStatusType[]
  isActive?: boolean
  activatedAfter?: Date
  activatedBefore?: Date
  needsFundingVerification?: boolean
}

export interface EnrollmentSortOptions {
  field: 'createdAt' | 'activatedAt' | 'status' | 'intake'
  direction: 'asc' | 'desc'
}

export interface PaginatedEnrollments {
  enrollments: Enrollment[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface EnrollmentStats {
  total: number
  byStatus: Record<EnrollmentStatusType, number>
  activeCount: number
  completionRate: number
  withdrawalRate: number
}

export class EnrollmentNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Enrollment', id)
  }
}

export class EnrollmentPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IEnrollmentRepository {
  /**
   * Find an enrollment by ID
   */
  findById(id: EnrollmentId): Promise<Result<Enrollment, EnrollmentNotFoundError>>

  /**
   * Find enrollment by application ID
   */
  findByApplicationId(
    applicationId: ApplicationId
  ): Promise<Result<Enrollment, EnrollmentNotFoundError>>

  /**
   * Find all enrollments for a student
   */
  findByStudentId(
    studentId: string,
    options?: {
      filters?: EnrollmentFilterOptions
      sort?: EnrollmentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedEnrollments>

  /**
   * Find all enrollments for a university
   */
  findByUniversityId(
    universityId: UniversityId,
    options?: {
      filters?: EnrollmentFilterOptions
      sort?: EnrollmentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedEnrollments>

  /**
   * Find enrollments for a specific program
   */
  findByProgramId(
    programId: ProgramId,
    options?: {
      filters?: EnrollmentFilterOptions
      sort?: EnrollmentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedEnrollments>

  /**
   * Find active enrollments for a student
   */
  findActiveByStudentId(studentId: string): Promise<Enrollment[]>

  /**
   * Find enrollments needing funding verification
   */
  findNeedingFundingVerification(
    universityId?: UniversityId,
    limit?: number
  ): Promise<Enrollment[]>

  /**
   * Check if enrollment exists for application
   */
  existsByApplicationId(applicationId: ApplicationId): Promise<boolean>

  /**
   * Check if enrollment exists
   */
  exists(id: EnrollmentId): Promise<boolean>

  /**
   * Save a new enrollment
   */
  save(enrollment: Enrollment): Promise<Result<void, EnrollmentPersistenceError>>

  /**
   * Update an existing enrollment
   */
  update(enrollment: Enrollment): Promise<Result<void, EnrollmentPersistenceError>>

  /**
   * Delete an enrollment (soft delete)
   */
  delete(id: EnrollmentId): Promise<Result<void, EnrollmentPersistenceError>>

  /**
   * Count enrollments by student
   */
  countByStudent(studentId: string, filters?: EnrollmentFilterOptions): Promise<number>

  /**
   * Count enrollments by university
   */
  countByUniversity(universityId: UniversityId, filters?: EnrollmentFilterOptions): Promise<number>

  /**
   * Get enrollment statistics for a university
   */
  getStatsByUniversity(universityId: UniversityId): Promise<EnrollmentStats>

  /**
   * Get enrollment statistics for a program
   */
  getStatsByProgram(programId: ProgramId): Promise<EnrollmentStats>

  /**
   * Get students enrolled in a specific intake
   */
  findByIntake(
    intake: string,
    options?: {
      universityId?: UniversityId
      programId?: ProgramId
      status?: EnrollmentStatusType
    }
  ): Promise<Enrollment[]>
}
