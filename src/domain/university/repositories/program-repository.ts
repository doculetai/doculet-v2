/**
 * Program Repository Interface
 *
 * Defines the contract for Program persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Program } from '../entities/program'
import { ProgramId } from '../value-objects/program-id'
import { UniversityId } from '../value-objects/university-id'
import type { ProgramTypeValue } from '../value-objects/program-type'

export interface ProgramFilterOptions {
  universityId?: string
  type?: ProgramTypeValue | ProgramTypeValue[]
  department?: string
  isActive?: boolean
  hasIntake?: string // Filter by available intake
  searchQuery?: string // Search in name, code, department
}

export interface ProgramSortOptions {
  field: 'name' | 'code' | 'department' | 'createdAt' | 'tuition'
  direction: 'asc' | 'desc'
}

export interface PaginatedPrograms {
  programs: Program[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export class ProgramNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Program', id)
  }
}

export class ProgramPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IProgramRepository {
  /**
   * Find a program by ID
   */
  findById(id: ProgramId): Promise<Result<Program, ProgramNotFoundError>>

  /**
   * Find a program by code within a university
   */
  findByCode(
    universityId: UniversityId,
    code: string
  ): Promise<Result<Program, ProgramNotFoundError>>

  /**
   * Find all programs for a university
   */
  findByUniversityId(
    universityId: UniversityId,
    options?: {
      filters?: ProgramFilterOptions
      sort?: ProgramSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedPrograms>

  /**
   * Find all active programs accepting applications for an intake
   */
  findActiveByIntake(
    intake: string,
    options?: {
      universityId?: UniversityId
      type?: ProgramTypeValue
      limit?: number
    }
  ): Promise<Program[]>

  /**
   * Search programs across universities
   */
  search(
    query: string,
    options?: {
      filters?: ProgramFilterOptions
      sort?: ProgramSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedPrograms>

  /**
   * Check if a program exists
   */
  exists(id: ProgramId): Promise<boolean>

  /**
   * Check if code is unique within university
   */
  isCodeUnique(universityId: UniversityId, code: string, excludeId?: ProgramId): Promise<boolean>

  /**
   * Save a new program
   */
  save(program: Program): Promise<Result<void, ProgramPersistenceError>>

  /**
   * Update an existing program
   */
  update(program: Program): Promise<Result<void, ProgramPersistenceError>>

  /**
   * Delete a program (soft delete)
   */
  delete(id: ProgramId): Promise<Result<void, ProgramPersistenceError>>

  /**
   * Count programs by university
   */
  countByUniversity(universityId: UniversityId, filters?: ProgramFilterOptions): Promise<number>

  /**
   * Get unique departments for a university
   */
  getDepartments(universityId: UniversityId): Promise<string[]>

  /**
   * Get program types offered by a university
   */
  getProgramTypes(universityId: UniversityId): Promise<ProgramTypeValue[]>
}
