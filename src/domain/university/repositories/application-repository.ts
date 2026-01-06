/**
 * Application Repository Interface
 *
 * Defines the contract for Application persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Application } from '../aggregates/application'
import { ApplicationId } from '../value-objects/application-id'
import { UniversityId } from '../value-objects/university-id'
import { ProgramId } from '../value-objects/program-id'
import type { ApplicationStatusType } from '../value-objects/application-status'

export interface ApplicationFilterOptions {
  studentId?: string
  universityId?: string
  programId?: string
  intake?: string
  status?: ApplicationStatusType | ApplicationStatusType[]
  submittedAfter?: Date
  submittedBefore?: Date
  hasDocuments?: boolean
}

export interface ApplicationSortOptions {
  field: 'createdAt' | 'submittedAt' | 'status' | 'intake'
  direction: 'asc' | 'desc'
}

export interface PaginatedApplications {
  applications: Application[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface ApplicationStats {
  total: number
  byStatus: Record<ApplicationStatusType, number>
  pendingReview: number
  acceptanceRate: number
  averageProcessingDays: number | null
}

export class ApplicationNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Application', id)
  }
}

export class ApplicationPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IApplicationRepository {
  /**
   * Find an application by ID
   */
  findById(id: ApplicationId): Promise<Result<Application, ApplicationNotFoundError>>

  /**
   * Find all applications for a student
   */
  findByStudentId(
    studentId: string,
    options?: {
      filters?: ApplicationFilterOptions
      sort?: ApplicationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedApplications>

  /**
   * Find all applications for a university
   */
  findByUniversityId(
    universityId: UniversityId,
    options?: {
      filters?: ApplicationFilterOptions
      sort?: ApplicationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedApplications>

  /**
   * Find applications for a specific program
   */
  findByProgramId(
    programId: ProgramId,
    options?: {
      filters?: ApplicationFilterOptions
      sort?: ApplicationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedApplications>

  /**
   * Find applications pending review
   */
  findPendingReview(
    universityId: UniversityId,
    limit?: number
  ): Promise<Application[]>

  /**
   * Check if student has existing application to a program
   */
  existsByStudentAndProgram(
    studentId: string,
    programId: ProgramId,
    intake?: string
  ): Promise<boolean>

  /**
   * Check if application exists
   */
  exists(id: ApplicationId): Promise<boolean>

  /**
   * Save a new application
   */
  save(application: Application): Promise<Result<void, ApplicationPersistenceError>>

  /**
   * Update an existing application
   */
  update(application: Application): Promise<Result<void, ApplicationPersistenceError>>

  /**
   * Delete an application (soft delete)
   */
  delete(id: ApplicationId): Promise<Result<void, ApplicationPersistenceError>>

  /**
   * Count applications by student
   */
  countByStudent(studentId: string, filters?: ApplicationFilterOptions): Promise<number>

  /**
   * Count applications by university
   */
  countByUniversity(universityId: UniversityId, filters?: ApplicationFilterOptions): Promise<number>

  /**
   * Get application statistics for a university
   */
  getStatsByUniversity(universityId: UniversityId): Promise<ApplicationStats>

  /**
   * Get application statistics for a program
   */
  getStatsByProgram(programId: ProgramId): Promise<ApplicationStats>

  /**
   * Bulk update application statuses
   */
  bulkUpdateStatus(
    ids: ApplicationId[],
    status: ApplicationStatusType,
    updatedBy: string,
    reason?: string
  ): Promise<Result<number, ApplicationPersistenceError>>
}
