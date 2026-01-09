/**
 * Disbursement Repository Interface
 *
 * Defines the contract for Disbursement persistence operations.
 * Disbursements are part of the Sponsorship context.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Disbursement } from '../aggregates/disbursement'
import { DisbursementId } from '../value-objects/disbursement-id'
import type { DisbursementPurposeType, DisbursementRecipientType } from '../types/disbursement-types'

/**
 * Disbursement Status Type
 */
export type DisbursementStatusType =
  | 'pending'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded'

/**
 * Re-export types from types file for backward compatibility
 */
export type { DisbursementPurposeType, DisbursementRecipientType } from '../types/disbursement-types'

/**
 * Disbursement filter options
 */
export interface DisbursementFilterOptions {
  sponsorId?: string
  recipientId?: string
  sponsorshipId?: string
  status?: DisbursementStatusType | DisbursementStatusType[]
  purpose?: DisbursementPurposeType | DisbursementPurposeType[]
  recipientType?: DisbursementRecipientType
  createdAfter?: Date
  createdBefore?: Date
}

/**
 * Disbursement sort options
 */
export interface DisbursementSortOptions {
  field: 'createdAt' | 'updatedAt' | 'amount' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Disbursement DTO (for repository layer)
 */
export interface DisbursementData {
  id: string
  sponsorId: string
  recipientId: string
  sponsorshipId?: string | null
  amountKobo: number
  currency: string
  purpose: DisbursementPurposeType
  purposeDescription?: string | null
  recipientType: DisbursementRecipientType
  status: DisbursementStatusType
  requiresApproval: boolean
  approvedAt?: string | null
  approvedBy?: string | null
  rejectionReason?: string | null
  paymentMethod?: string | null
  paymentReference?: string | null
  transactionId?: string | null
  bankAccountId?: string | null
  bankName?: string | null
  accountNumberLast4?: string | null
  scheduledFor?: string | null
  processedAt?: string | null
  completedAt?: string | null
  failedAt?: string | null
  failureReason?: string | null
  supportingDocuments?: string[] | null
  notes?: string | null
  version: number
  createdAt: string
  updatedAt: string
  createdBy?: string | null
  updatedBy?: string | null
}

/**
 * Paginated disbursements result
 */
export interface PaginatedDisbursements {
  items: DisbursementData[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Disbursement repository errors
 */
export class DisbursementNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Disbursement', id)
  }
}

export class DisbursementPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

/**
 * Disbursement Repository Interface
 */
export interface IDisbursementRepository {
  /**
   * Find disbursement aggregate by ID
   */
  findById(id: DisbursementId): Promise<Result<Disbursement, DisbursementNotFoundError>>

  /**
   * Save a new disbursement aggregate
   */
  save(disbursement: Disbursement): Promise<Result<void, DisbursementPersistenceError>>

  /**
   * Update an existing disbursement aggregate
   */
  update(disbursement: Disbursement): Promise<Result<void, DisbursementPersistenceError>>

  /**
   * Find disbursements by sponsor ID (returns DTOs for read operations)
   */
  findBySponsorId(
    sponsorId: string,
    options?: {
      filters?: DisbursementFilterOptions
      sort?: DisbursementSortOptions
      page?: number
      limit?: number
    }
  ): Promise<Result<PaginatedDisbursements, DisbursementPersistenceError>>

  /**
   * Find disbursements by recipient ID (returns DTOs for read operations)
   */
  findByRecipientId(
    recipientId: string,
    options?: {
      filters?: DisbursementFilterOptions
      sort?: DisbursementSortOptions
      page?: number
      limit?: number
    }
  ): Promise<Result<PaginatedDisbursements, DisbursementPersistenceError>>

  /**
   * Find disbursements by sponsorship ID (returns DTOs for read operations)
   */
  findBySponsorshipId(
    sponsorshipId: string,
    options?: {
      filters?: DisbursementFilterOptions
      sort?: DisbursementSortOptions
      page?: number
      limit?: number
    }
  ): Promise<Result<PaginatedDisbursements, DisbursementPersistenceError>>

  /**
   * Count disbursements by sponsor
   */
  countBySponsor(sponsorId: string, filters?: DisbursementFilterOptions): Promise<Result<number, DisbursementPersistenceError>>

  /**
   * Get disbursement statistics for a sponsor
   */
  getSponsorStats(sponsorId: string): Promise<
    Result<
      {
        total: number
        pending: number
        approved: number
        processing: number
        completed: number
        failed: number
        totalAmountKobo: number
        completedAmountKobo: number
      },
      DisbursementPersistenceError
    >
  >
}

