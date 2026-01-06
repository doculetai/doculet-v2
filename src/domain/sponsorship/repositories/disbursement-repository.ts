/**
 * Disbursement Repository Interface
 *
 * Defines the contract for Disbursement persistence operations.
 * Disbursements are part of the Sponsorship context.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'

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
 * Disbursement Purpose Type
 */
export type DisbursementPurposeType =
  | 'tuition'
  | 'accommodation'
  | 'living_expenses'
  | 'books'
  | 'travel'
  | 'other'

/**
 * Disbursement Recipient Type
 */
export type DisbursementRecipientType = 'student' | 'university' | 'vendor'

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
   * Find disbursement by ID
   */
  findById(id: string): Promise<Result<DisbursementData | null, DisbursementPersistenceError>>

  /**
   * Find disbursements by sponsor ID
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
   * Find disbursements by recipient ID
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
   * Find disbursements by sponsorship ID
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

