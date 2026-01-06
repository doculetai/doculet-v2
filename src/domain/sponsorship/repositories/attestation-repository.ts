/**
 * Attestation Repository Interface
 *
 * Defines the contract for Attestation persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Attestation } from '../aggregates/attestation'
import { AttestationId } from '../value-objects/attestation-id'
import { SponsorshipId } from '../value-objects/sponsorship-id'
import type { AttestationStatusType } from '../value-objects/attestation-status'
import type { FraudCheckStatusType } from '../value-objects/fraud-check-status'

export interface AttestationFilterOptions {
  sponsorshipId?: string
  documentId?: string
  sponsorId?: string
  studentId?: string
  status?: AttestationStatusType | AttestationStatusType[]
  fraudStatus?: FraudCheckStatusType | FraudCheckStatusType[]
  isSigned?: boolean
  needsReview?: boolean
  createdAfter?: Date
  createdBefore?: Date
}

export interface AttestationSortOptions {
  field: 'createdAt' | 'signedAt' | 'status' | 'expiresAt'
  direction: 'asc' | 'desc'
}

export interface PaginatedAttestations {
  attestations: Attestation[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export class AttestationNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Attestation', id)
  }
}

export class AttestationPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IAttestationRepository {
  /**
   * Find an attestation by ID
   */
  findById(id: AttestationId): Promise<Result<Attestation, AttestationNotFoundError>>

  /**
   * Find attestation by sponsorship and document
   */
  findBySponsorshipAndDocument(
    sponsorshipId: SponsorshipId,
    documentId: string
  ): Promise<Result<Attestation, AttestationNotFoundError>>

  /**
   * Find all attestations for a document
   */
  findByDocumentId(
    documentId: string,
    options?: {
      filters?: AttestationFilterOptions
      sort?: AttestationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAttestations>

  /**
   * Find all attestations for a sponsorship
   */
  findBySponsorshipId(
    sponsorshipId: SponsorshipId,
    options?: {
      filters?: AttestationFilterOptions
      sort?: AttestationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAttestations>

  /**
   * Find all attestations for a sponsor (across all sponsorships)
   */
  findBySponsorId(
    sponsorId: string,
    options?: {
      filters?: AttestationFilterOptions
      sort?: AttestationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAttestations>

  /**
   * Find pending attestations for a sponsor
   */
  findPendingBySponsor(sponsorId: string): Promise<Attestation[]>

  /**
   * Find attestations needing admin review
   */
  findNeedingReview(limit?: number): Promise<Attestation[]>

  /**
   * Find attestations flagged for fraud
   */
  findFlagged(limit?: number): Promise<Attestation[]>

  /**
   * Find expired pending attestations (for batch processing)
   */
  findExpiredPending(limit?: number): Promise<Attestation[]>

  /**
   * Check if an attestation exists
   */
  exists(id: AttestationId): Promise<boolean>

  /**
   * Check if attestation exists for sponsorship and document
   */
  existsForSponsorshipAndDocument(
    sponsorshipId: SponsorshipId,
    documentId: string
  ): Promise<boolean>

  /**
   * Save a new attestation
   */
  save(attestation: Attestation): Promise<Result<void, AttestationPersistenceError>>

  /**
   * Update an existing attestation
   */
  update(attestation: Attestation): Promise<Result<void, AttestationPersistenceError>>

  /**
   * Delete an attestation
   */
  delete(id: AttestationId): Promise<Result<void, AttestationPersistenceError>>

  /**
   * Count attestations by sponsor
   */
  countBySponsor(sponsorId: string, filters?: AttestationFilterOptions): Promise<number>

  /**
   * Count attestations by student
   */
  countByStudent(studentId: string, filters?: AttestationFilterOptions): Promise<number>

  /**
   * Get attestation statistics
   */
  getStats(userId: string, role: 'student' | 'sponsor'): Promise<{
    total: number
    pending: number
    signed: number
    approved: number
    flagged: number
    rejected: number
  }>
}
