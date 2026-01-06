/**
 * Identity Verification Repository Interface
 *
 * Defines the contract for persisting and retrieving IdentityVerification aggregates.
 */

import type { IdentityVerification } from '../aggregates/identity-verification'
import type { IdentityVerificationId } from '../value-objects/identity-verification-id'
import type { IdentityVerificationStatusType } from '../value-objects/verification-status'

/**
 * Query options for finding verifications
 */
export interface FindVerificationsQuery {
  userId?: string
  status?: IdentityVerificationStatusType | IdentityVerificationStatusType[]
  verificationType?: string
  createdAfter?: Date
  createdBefore?: Date
  limit?: number
  offset?: number
}

/**
 * Result of a paginated query
 */
export interface PaginatedResult<T> {
  items: T[]
  total: number
  hasMore: boolean
}

/**
 * Repository interface for IdentityVerification aggregate
 */
export interface IIdentityVerificationRepository {
  /**
   * Find a verification by its ID
   */
  findById(id: IdentityVerificationId): Promise<IdentityVerification | null>

  /**
   * Find a verification by user ID (most recent)
   */
  findByUserId(userId: string): Promise<IdentityVerification | null>

  /**
   * Find all verifications for a user
   */
  findAllByUserId(userId: string): Promise<IdentityVerification[]>

  /**
   * Find the latest completed verification for a user
   */
  findLatestCompletedByUserId(userId: string): Promise<IdentityVerification | null>

  /**
   * Find verifications matching query criteria
   */
  findMany(query: FindVerificationsQuery): Promise<PaginatedResult<IdentityVerification>>

  /**
   * Find expired verifications that need cleanup
   */
  findExpired(before: Date): Promise<IdentityVerification[]>

  /**
   * Check if user has a pending verification
   */
  hasPendingVerification(userId: string): Promise<boolean>

  /**
   * Check if user has completed verification
   */
  hasCompletedVerification(userId: string): Promise<boolean>

  /**
   * Save a new verification
   */
  save(verification: IdentityVerification): Promise<void>

  /**
   * Update an existing verification
   */
  update(verification: IdentityVerification): Promise<void>

  /**
   * Delete a verification (soft delete)
   */
  delete(id: IdentityVerificationId): Promise<void>

  /**
   * Count verifications by status
   */
  countByStatus(status: IdentityVerificationStatusType): Promise<number>

  /**
   * Get verification statistics for a time period
   */
  getStatistics(startDate: Date, endDate: Date): Promise<VerificationStatistics>
}

/**
 * Verification statistics
 */
export interface VerificationStatistics {
  total: number
  completed: number
  failed: number
  pending: number
  averageCompletionTimeMs: number | null
  successRate: number
  byType: Record<string, number>
}
