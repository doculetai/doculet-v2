/**
 * Sponsorship Repository Interface
 *
 * Defines the contract for Sponsorship persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Sponsorship } from '../aggregates/sponsorship'
import { SponsorshipId } from '../value-objects/sponsorship-id'
import type { SponsorshipStatusType } from '../value-objects/sponsorship-status'
import type { SponsorRelationshipType } from '../value-objects/sponsor-relationship'
import type { FraudCheckStatusType } from '../value-objects/fraud-check-status'

export interface SponsorshipFilterOptions {
  studentId?: string
  sponsorId?: string
  status?: SponsorshipStatusType | SponsorshipStatusType[]
  relationship?: SponsorRelationshipType | SponsorRelationshipType[]
  fraudStatus?: FraudCheckStatusType | FraudCheckStatusType[]
  hasCommitment?: boolean
  createdAfter?: Date
  createdBefore?: Date
}

export interface SponsorshipSortOptions {
  field: 'createdAt' | 'updatedAt' | 'status' | 'relationship'
  direction: 'asc' | 'desc'
}

export interface PaginatedSponsorships {
  sponsorships: Sponsorship[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export class SponsorshipNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Sponsorship', id)
  }
}

export class SponsorshipPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface ISponsorshipRepository {
  /**
   * Find a sponsorship by ID
   */
  findById(id: SponsorshipId): Promise<Result<Sponsorship, SponsorshipNotFoundError>>

  /**
   * Find sponsorship by student and sponsor
   */
  findByStudentAndSponsor(
    studentId: string,
    sponsorId: string
  ): Promise<Result<Sponsorship, SponsorshipNotFoundError>>

  /**
   * Find all sponsorships for a student
   */
  findByStudentId(
    studentId: string,
    options?: {
      filters?: SponsorshipFilterOptions
      sort?: SponsorshipSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedSponsorships>

  /**
   * Find all sponsorships for a sponsor (students they sponsor)
   */
  findBySponsorId(
    sponsorId: string,
    options?: {
      filters?: SponsorshipFilterOptions
      sort?: SponsorshipSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedSponsorships>

  /**
   * Find sponsorships flagged for fraud review
   */
  findFlagged(limit?: number): Promise<Sponsorship[]>

  /**
   * Check if a sponsorship exists between student and sponsor
   */
  existsBetween(studentId: string, sponsorId: string): Promise<boolean>

  /**
   * Check if a sponsorship exists
   */
  exists(id: SponsorshipId): Promise<boolean>

  /**
   * Save a new sponsorship
   */
  save(sponsorship: Sponsorship): Promise<Result<void, SponsorshipPersistenceError>>

  /**
   * Update an existing sponsorship
   */
  update(sponsorship: Sponsorship): Promise<Result<void, SponsorshipPersistenceError>>

  /**
   * Delete a sponsorship (soft delete)
   */
  delete(id: SponsorshipId): Promise<Result<void, SponsorshipPersistenceError>>

  /**
   * Count sponsorships by student
   */
  countByStudent(studentId: string, filters?: SponsorshipFilterOptions): Promise<number>

  /**
   * Count sponsorships by sponsor
   */
  countBySponsor(sponsorId: string, filters?: SponsorshipFilterOptions): Promise<number>

  /**
   * Get sponsorship statistics
   */
  getStats(userId: string, role: 'student' | 'sponsor'): Promise<{
    total: number
    active: number
    pending: number
    revoked: number
    totalCommitmentCents: number
  }>
}
