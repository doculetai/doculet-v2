/**
 * Attestation Mapper
 *
 * Maps between Attestation aggregate and Supabase attestations table.
 */

import { Attestation } from '@/domain/sponsorship/aggregates/attestation'
import { AttestationId } from '@/domain/sponsorship/value-objects/attestation-id'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import { AttestationStatus } from '@/domain/sponsorship/value-objects/attestation-status'
import { FraudCheckStatus } from '@/domain/sponsorship/value-objects/fraud-check-status'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'
import type { Tables, TablesInsert, TablesUpdate } from '@/lib/supabase/database.types'

/**
 * Database row type for attestations table - matches Supabase generated types
 */
export type AttestationRow = Tables<'attestations'>
export type AttestationInsert = TablesInsert<'attestations'>
export type AttestationUpdate = TablesUpdate<'attestations'>

/**
 * Derive fraud status from attestation status
 * Since DB doesn't have a separate fraud_status field, we derive it from the attestation status
 */
function deriveFraudStatus(status: string): FraudCheckStatus {
  switch (status) {
    case 'approved':
      return FraudCheckStatus.passed()
    case 'flagged':
      return FraudCheckStatus.flagged()
    case 'rejected':
      return FraudCheckStatus.blocked()
    default:
      return FraudCheckStatus.pending()
  }
}

/**
 * Mapper for Attestation aggregate
 */
export class AttestationMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: AttestationRow): Attestation | null {
    // Create attestation ID
    const id = AttestationId.fromTrusted(row.id)

    // Create sponsorship ID
    const sponsorshipId = SponsorshipId.fromTrusted(row.sponsorship_id)

    // Create user IDs
    const sponsorId = UserId.fromString(row.sponsor_id)
    const studentId = UserId.fromString(row.student_id)

    // Create status
    const statusResult = AttestationStatus.create(row.status)
    if (!Result.isOk(statusResult)) {
      console.error('Failed to create AttestationStatus:', statusResult.error.message)
      return null
    }

    // Derive fraud status from attestation status (DB doesn't have separate fraud_status field)
    const fraudStatus = deriveFraudStatus(row.status)

    // Build audit info - DB doesn't have created_by/updated_by, use student_id as default
    const auditInfo: AuditInfo = {
      createdAt: new Date(row.created_at),
      createdBy: row.student_id,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.student_id,
    }

    // Reconstitute aggregate
    // Map DB fields to domain fields:
    // - ip_address -> signatureIp (DB stores as 'unknown' type which is inet)
    // - target_id -> documentId (DB uses target_id/target_type for polymorphic references)
    // - verified_by -> reviewedBy
    // - verified_at -> reviewedAt
    // - rejection_reason -> reviewNotes
    return Attestation.reconstitute({
      id,
      sponsorshipId,
      documentId: row.target_id ?? '', // target_id is used for document reference
      sponsorId,
      studentId,
      status: statusResult.value,
      fraudStatus,
      signedAt: row.signed_at ? new Date(row.signed_at) : null,
      signatureIp: row.ip_address ? String(row.ip_address) : null, // ip_address is inet type
      expiresAt: row.expires_at ? new Date(row.expires_at) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days if null
      reviewedBy: row.verified_by,
      reviewedAt: row.verified_at ? new Date(row.verified_at) : null,
      reviewNotes: row.rejection_reason,
      flagReasons: [], // DB doesn't have flag_reasons field, default to empty
      riskScore: null, // DB doesn't have risk_score field
      auditInfo,
      version: row.version ?? 0,
    })
  }

  /**
   * Convert domain aggregate to database row for insert
   * Maps domain fields to DB fields:
   * - documentId -> target_id (with target_type = 'document')
   * - signatureIp -> ip_address
   * - reviewedBy -> verified_by
   * - reviewedAt -> verified_at
   * - reviewNotes -> rejection_reason
   */
  static toInsert(attestation: Attestation): AttestationInsert {
    return {
      id: attestation.id.value,
      sponsorship_id: attestation.sponsorshipId.value,
      sponsor_id: attestation.sponsorId.value,
      student_id: attestation.studentId.value,
      attestation_type: 'sponsorship', // Default type for sponsor attestations
      statement: `I attest to sponsoring this student`, // Default statement
      status: attestation.status.value,
      signed_at: attestation.signedAt?.toISOString() ?? null,
      ip_address: attestation.signatureIp ?? undefined,
      expires_at: attestation.expiresAt.toISOString(),
      target_id: attestation.documentId || null, // documentId maps to target_id
      target_type: attestation.documentId ? 'document' : null,
      verified_by: attestation.reviewedBy,
      verified_at: attestation.reviewedAt?.toISOString() ?? null,
      rejection_reason: attestation.reviewNotes,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   * Maps domain fields to DB fields
   */
  static toUpdate(attestation: Attestation): AttestationUpdate {
    return {
      status: attestation.status.value,
      signed_at: attestation.signedAt?.toISOString() ?? null,
      ip_address: attestation.signatureIp ?? undefined,
      verified_by: attestation.reviewedBy,
      verified_at: attestation.reviewedAt?.toISOString() ?? null,
      rejection_reason: attestation.reviewNotes,
      target_id: attestation.documentId || null,
      target_type: attestation.documentId ? 'document' : null,
    }
  }
}
