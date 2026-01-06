/**
 * Verification Repository Interface
 *
 * Defines the contract for persisting and retrieving Verification aggregates.
 * Implementation lives in the infrastructure layer.
 */

import type { Verification } from '../aggregates/verification'
import type { VerificationId } from '../value-objects/verification-id'
import type { VerificationStatus } from '../value-objects/verification-status'
import type { UserId } from '@/domain/shared/value-objects/user-id'
import type { PaginatedResult, PaginationParams } from '@/domain/shared/types'

/**
 * Document ID type (from Document context)
 */
interface DocumentId {
  value: string
}

/**
 * Filters for verification queries
 */
export interface VerificationFilters {
  status?: VerificationStatus
  tier?: string
  riskLevel?: string
  userId?: UserId
  documentId?: DocumentId
  dateFrom?: Date
  dateTo?: Date
  requiresManualReview?: boolean
}

/**
 * Sort options for verification queries
 */
export interface VerificationSortOptions {
  field: 'createdAt' | 'updatedAt' | 'trustScore' | 'riskLevel'
  direction: 'asc' | 'desc'
}

/**
 * Repository interface for Verification aggregate
 */
export interface IVerificationRepository {
  /**
   * Find a verification by ID
   */
  findById(id: VerificationId): Promise<Verification | null>

  /**
   * Find all verifications for a document
   */
  findByDocumentId(documentId: DocumentId): Promise<Verification[]>

  /**
   * Find all verifications for a user
   */
  findByUserId(
    userId: UserId,
    pagination?: PaginationParams
  ): Promise<PaginatedResult<Verification>>

  /**
   * Find verifications with filters
   */
  findAll(
    filters?: VerificationFilters,
    pagination?: PaginationParams,
    sort?: VerificationSortOptions
  ): Promise<PaginatedResult<Verification>>

  /**
   * Find verifications requiring manual review
   */
  findPendingReview(pagination?: PaginationParams): Promise<PaginatedResult<Verification>>

  /**
   * Find expired verifications (for batch processing)
   */
  findExpired(limit?: number): Promise<Verification[]>

  /**
   * Save a verification (create or update)
   */
  save(verification: Verification): Promise<void>

  /**
   * Delete a verification
   */
  delete(id: VerificationId): Promise<void>

  /**
   * Check if a verification exists
   */
  exists(id: VerificationId): Promise<boolean>

  /**
   * Count verifications matching filters
   */
  count(filters?: VerificationFilters): Promise<number>

  /**
   * Get verification statistics
   */
  getStatistics(filters?: {
    userId?: UserId
    dateFrom?: Date
    dateTo?: Date
  }): Promise<VerificationStatistics>
}

/**
 * Verification statistics
 */
export interface VerificationStatistics {
  total: number
  verified: number
  rejected: number
  pending: number
  expired: number
  averageTrustScore: number
  byTier: {
    ai_only: number
    bank_confirmed: number
    full: number
  }
  byRiskLevel: {
    low: number
    medium: number
    high: number
    critical: number
  }
}
