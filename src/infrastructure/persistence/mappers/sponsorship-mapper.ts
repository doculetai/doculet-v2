/**
 * Sponsorship Mapper
 *
 * Maps between Sponsorship aggregate and Supabase sponsorships table.
 */

import { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import { SponsorshipStatus } from '@/domain/sponsorship/value-objects/sponsorship-status'
import { SponsorRelationship } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import { CommitmentAmount } from '@/domain/sponsorship/value-objects/commitment-amount'
import { CommitmentPeriod } from '@/domain/sponsorship/value-objects/commitment-period'
import { FraudCheckStatus } from '@/domain/sponsorship/value-objects/fraud-check-status'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

/**
 * Database row type for sponsorships table
 * Note: Uses committed_amount_kobo to match database schema (Nigerian currency subunit)
 */
export interface SponsorshipPersistenceData {
  id: string
  student_id: string
  sponsor_id: string
  relationship: string
  status: string
  committed_amount_kobo: number | null
  currency: string | null
  commitment_period: string | null
  fraud_status: string
  invitation_id: string | null
  notes: string | null
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
  version: number
}

/**
 * Mapper for Sponsorship aggregate
 */
export class SponsorshipMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: SponsorshipPersistenceData): Sponsorship | null {
    // Create sponsorship ID
    const id = SponsorshipId.fromTrusted(row.id)

    // Create user IDs
    const studentId = UserId.fromString(row.student_id)
    const sponsorId = UserId.fromString(row.sponsor_id)

    // Create relationship
    const relationshipResult = SponsorRelationship.create(row.relationship)
    if (!Result.isOk(relationshipResult)) {
      console.error('Failed to create SponsorRelationship:', relationshipResult.error.message)
      return null
    }

    // Create status
    const statusResult = SponsorshipStatus.create(row.status)
    if (!Result.isOk(statusResult)) {
      console.error('Failed to create SponsorshipStatus:', statusResult.error.message)
      return null
    }

    // Create commitment amount if present
    // Note: Database uses committed_amount_kobo; domain uses cents as abstract subunit
    let commitmentAmount: CommitmentAmount | null = null
    if (row.committed_amount_kobo !== null && row.committed_amount_kobo !== undefined) {
      const amountResult = CommitmentAmount.create(
        row.committed_amount_kobo,
        (row.currency as 'NGN' | 'USD' | 'GBP' | 'EUR') || 'NGN'
      )
      if (Result.isOk(amountResult)) {
        commitmentAmount = amountResult.value
      }
    }

    // Create commitment period if present
    let commitmentPeriod: CommitmentPeriod | null = null
    if (row.commitment_period) {
      const periodResult = CommitmentPeriod.create(row.commitment_period)
      if (Result.isOk(periodResult)) {
        commitmentPeriod = periodResult.value
      }
    }

    // Create fraud status
    const fraudStatusResult = FraudCheckStatus.create(row.fraud_status)
    if (!Result.isOk(fraudStatusResult)) {
      console.error('Failed to create FraudCheckStatus:', fraudStatusResult.error.message)
      return null
    }

    // Build audit info
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.created_by || row.student_id,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.updated_by || row.student_id,
    }

    // Reconstitute aggregate
    return Sponsorship.reconstitute({
      id,
      studentId,
      sponsorId,
      relationship: relationshipResult.value,
      status: statusResult.value,
      commitmentAmount,
      commitmentPeriod,
      fraudStatus: fraudStatusResult.value,
      invitationId: row.invitation_id,
      notes: row.notes,
      auditInfo,
      version: row.version || 0,
    })
  }

  /**
   * Convert domain aggregate to database row for insert
   * Note: Maps domain cents to database committed_amount_kobo
   */
  static toInsert(sponsorship: Sponsorship): Omit<SponsorshipPersistenceData, 'created_at' | 'updated_at' | 'version'> {
    const commitment = sponsorship.commitmentAmount

    return {
      id: sponsorship.id.value,
      student_id: sponsorship.studentId.value,
      sponsor_id: sponsorship.sponsorId.value,
      relationship: sponsorship.relationship.value,
      status: sponsorship.status.value,
      committed_amount_kobo: commitment?.cents ?? null,
      currency: commitment?.currency ?? null,
      commitment_period: sponsorship.commitmentPeriod?.value ?? null,
      fraud_status: sponsorship.fraudStatus.value,
      invitation_id: sponsorship.invitationId,
      notes: sponsorship.notes,
      created_by: sponsorship.auditInfo.createdBy ?? null,
      updated_by: sponsorship.auditInfo.updatedBy ?? null,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   * Note: Maps domain cents to database committed_amount_kobo
   */
  static toUpdate(sponsorship: Sponsorship): Partial<SponsorshipPersistenceData> {
    const commitment = sponsorship.commitmentAmount

    return {
      status: sponsorship.status.value,
      committed_amount_kobo: commitment?.cents ?? null,
      currency: commitment?.currency ?? null,
      commitment_period: sponsorship.commitmentPeriod?.value ?? null,
      fraud_status: sponsorship.fraudStatus.value,
      notes: sponsorship.notes,
      updated_by: sponsorship.auditInfo.updatedBy,
    }
  }
}
