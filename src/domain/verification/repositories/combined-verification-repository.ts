/**
 * Combined Verification Repository Interface
 *
 * Defines the contract for persisting and retrieving CombinedVerification aggregates.
 * Implementation lives in the infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { CombinedVerification } from '../aggregates/combined-verification'
import { CombinedVerificationId } from '../value-objects/combined-verification-id'
import { UserId } from '@/domain/shared/value-objects/user-id'

export class CombinedVerificationNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('CombinedVerification', id)
  }
}

export class CombinedVerificationPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

/**
 * Repository interface for CombinedVerification aggregate
 */
export interface ICombinedVerificationRepository {
  /**
   * Find a combined verification by ID
   */
  findById(
    id: CombinedVerificationId
  ): Promise<Result<CombinedVerification, CombinedVerificationNotFoundError>>

  /**
   * Find combined verification for a student
   */
  findByStudentId(
    studentId: UserId
  ): Promise<Result<CombinedVerification, CombinedVerificationNotFoundError>>

  /**
   * Check if combined verification exists for a student
   */
  existsByStudentId(studentId: UserId): Promise<boolean>

  /**
   * Save a new combined verification
   */
  save(
    verification: CombinedVerification
  ): Promise<Result<void, CombinedVerificationPersistenceError>>

  /**
   * Update an existing combined verification
   */
  update(
    verification: CombinedVerification
  ): Promise<Result<void, CombinedVerificationPersistenceError>>

  /**
   * Delete a combined verification (soft delete)
   */
  delete(
    id: CombinedVerificationId
  ): Promise<Result<void, CombinedVerificationPersistenceError>>
}

