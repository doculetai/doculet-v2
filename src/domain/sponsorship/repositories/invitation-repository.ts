/**
 * Sponsor Invitation Repository Interface
 *
 * Defines the contract for SponsorInvitation persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { SponsorInvitation } from '../aggregates/sponsor-invitation'
import { InvitationId } from '../value-objects/invitation-id'
import { InvitationToken } from '../value-objects/invitation-token'
import type { InvitationStatusType } from '../value-objects/invitation-status'
import type { SponsorRelationshipType } from '../value-objects/sponsor-relationship'

export interface InvitationFilterOptions {
  studentId?: string
  sponsorEmail?: string
  status?: InvitationStatusType | InvitationStatusType[]
  relationship?: SponsorRelationshipType | SponsorRelationshipType[]
  isExpired?: boolean
  createdAfter?: Date
  createdBefore?: Date
}

export interface InvitationSortOptions {
  field: 'createdAt' | 'expiresAt' | 'status'
  direction: 'asc' | 'desc'
}

export interface PaginatedInvitations {
  invitations: SponsorInvitation[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export class InvitationNotFoundError extends NotFoundError {
  constructor(idOrToken: string) {
    super('SponsorInvitation', idOrToken)
  }
}

export class InvitationPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface ISponsorInvitationRepository {
  /**
   * Find an invitation by ID
   */
  findById(id: InvitationId): Promise<Result<SponsorInvitation, InvitationNotFoundError>>

  /**
   * Find an invitation by token
   */
  findByToken(token: InvitationToken): Promise<Result<SponsorInvitation, InvitationNotFoundError>>

  /**
   * Find an invitation by token string
   */
  findByTokenString(token: string): Promise<Result<SponsorInvitation, InvitationNotFoundError>>

  /**
   * Find pending invitation for a student-email pair
   */
  findPendingByStudentAndEmail(
    studentId: string,
    sponsorEmail: string
  ): Promise<SponsorInvitation | null>

  /**
   * Find all invitations sent by a student
   */
  findByStudentId(
    studentId: string,
    options?: {
      filters?: InvitationFilterOptions
      sort?: InvitationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedInvitations>

  /**
   * Find all invitations for a sponsor email
   */
  findBySponsorEmail(
    email: string,
    options?: {
      filters?: InvitationFilterOptions
      sort?: InvitationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedInvitations>

  /**
   * Find expired pending invitations (for batch processing)
   */
  findExpiredPending(limit?: number): Promise<SponsorInvitation[]>

  /**
   * Check if an invitation exists
   */
  exists(id: InvitationId): Promise<boolean>

  /**
   * Check if a pending invitation exists for student-email pair
   */
  hasPendingInvitation(studentId: string, sponsorEmail: string): Promise<boolean>

  /**
   * Save a new invitation
   */
  save(invitation: SponsorInvitation): Promise<Result<void, InvitationPersistenceError>>

  /**
   * Update an existing invitation
   */
  update(invitation: SponsorInvitation): Promise<Result<void, InvitationPersistenceError>>

  /**
   * Delete an invitation
   */
  delete(id: InvitationId): Promise<Result<void, InvitationPersistenceError>>

  /**
   * Count invitations by student
   */
  countByStudent(studentId: string, filters?: InvitationFilterOptions): Promise<number>

  /**
   * Get invitation statistics for a student
   */
  getStatsByStudent(studentId: string): Promise<{
    total: number
    pending: number
    accepted: number
    declined: number
    expired: number
  }>
}
