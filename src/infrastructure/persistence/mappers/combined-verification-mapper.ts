/**
 * Combined Verification Mapper
 *
 * Maps between domain aggregates and persistence data.
 */

import { CombinedVerification } from '@/domain/verification/aggregates/combined-verification'
import { CombinedVerificationId } from '@/domain/verification/value-objects/combined-verification-id'
import { VerificationMode } from '@/domain/verification/value-objects/verification-mode'
import { CombinedVerificationStatus } from '@/domain/verification/value-objects/combined-verification-status'
import { UserId } from '@/domain/shared/value-objects/user-id'

// ============================================================================
// Persistence Data Types
// ============================================================================

export interface CombinedVerificationPersistenceData {
  id: string
  student_id: string
  verification_mode: string
  university_ipeds_id?: string | null
  university_name?: string | null
  ipeds_required_coa_cents?: number | null
  student_documents_cents: number
  student_mono_balance_cents: number
  student_mono_included: boolean
  sponsor_documents_cents: number
  sponsor_mono_balance_cents: number
  total_verified_cents: number
  student_tier?: string | null
  sponsor_tiers?: unknown
  ipeds_comparison?: unknown
  status: string
  certificate_id?: string | null
  certificate_url?: string | null
  certificate_generated_at?: string | null
  parties_included?: unknown
  documents_included?: unknown
  mono_accounts_included?: unknown
  created_at: string
  updated_at: string
}

// ============================================================================
// Mapper
// ============================================================================

export class CombinedVerificationMapper {
  /**
   * Map persistence data to domain aggregate
   */
  static toDomain(
    data: CombinedVerificationPersistenceData
  ): CombinedVerification | null {
    try {
      const id = CombinedVerificationId.fromString(data.id)
      const studentId = UserId.fromString(data.student_id)
      const verificationMode = VerificationMode.fromString(data.verification_mode)
      const status = CombinedVerificationStatus.fromString(data.status)

      // Parse JSONB fields
      const sponsorTiers = Array.isArray(data.sponsor_tiers)
        ? (data.sponsor_tiers as Array<{ sponsorId: string; tier: string }>)
        : []
      const partiesIncluded = Array.isArray(data.parties_included)
        ? (data.parties_included as Array<{ type: 'student' | 'sponsor'; id: string; name: string }>)
        : []
      const documentsIncluded = Array.isArray(data.documents_included)
        ? (data.documents_included as string[])
        : []
      const monoAccountsIncluded = Array.isArray(data.mono_accounts_included)
        ? (data.mono_accounts_included as string[])
        : []
      const ipedsComparison = data.ipeds_comparison
        ? (data.ipeds_comparison as {
            requiredCOACents: number
            sufficiency: 'sufficient' | 'insufficient'
            gapCents: number
            coveragePercent: number
          })
        : undefined

      return CombinedVerification.reconstitute({
        id,
        studentId,
        verificationMode,
        status,
        universityIpedsId: data.university_ipeds_id ?? undefined,
        universityName: data.university_name ?? undefined,
        ipedsRequiredCOACents: data.ipeds_required_coa_cents ?? undefined,
        studentDocumentsCents: data.student_documents_cents,
        studentMonoBalanceCents: data.student_mono_balance_cents,
        studentMonoIncluded: data.student_mono_included,
        sponsorDocumentsCents: data.sponsor_documents_cents,
        sponsorMonoBalanceCents: data.sponsor_mono_balance_cents,
        totalVerifiedCents: data.total_verified_cents,
        studentTier: (data.student_tier as 'document' | 'bank_confirmed' | 'mixed') || 'document',
        sponsorTiers: sponsorTiers.map((t) => ({
          sponsorId: t.sponsorId,
          tier: t.tier as 'document' | 'bank_confirmed' | 'mixed',
        })),
        ipedsComparison,
        certificateId: data.certificate_id ?? undefined,
        certificateUrl: data.certificate_url ?? undefined,
        certificateGeneratedAt: data.certificate_generated_at
          ? new Date(data.certificate_generated_at)
          : undefined,
        partiesIncluded,
        documentsIncluded,
        monoAccountsIncluded,
        audit: {
          createdAt: new Date(data.created_at),
          createdBy: data.student_id,
          updatedAt: new Date(data.updated_at),
          updatedBy: data.student_id,
        },
        version: 0, // Would track version for optimistic concurrency
      })
    } catch (error) {
      console.error('[CombinedVerificationMapper] Error mapping to domain:', error)
      return null
    }
  }

  /**
   * Map domain aggregate to persistence data
   */
  static toPersistence(
    verification: CombinedVerification
  ): CombinedVerificationPersistenceData {
    return {
      id: verification.id.value,
      student_id: verification.studentId.value,
      verification_mode: verification.verificationMode.value,
      university_ipeds_id: verification.universityIpedsId ?? null,
      university_name: verification['_universityName'] ?? null,
      ipeds_required_coa_cents: verification['_ipedsRequiredCOACents'] ?? null,
      student_documents_cents: verification['_studentDocumentsCents'],
      student_mono_balance_cents: verification['_studentMonoBalanceCents'],
      student_mono_included: verification['_studentMonoIncluded'],
      sponsor_documents_cents: verification['_sponsorDocumentsCents'],
      sponsor_mono_balance_cents: verification['_sponsorMonoBalanceCents'],
      total_verified_cents: verification.totalVerifiedCents,
      student_tier: verification['_studentTier'],
      sponsor_tiers: verification['_sponsorTiers'],
      ipeds_comparison: verification['_ipedsComparison'] ?? null,
      status: verification.status.value,
      certificate_id: verification.certificateId ?? null,
      certificate_url: verification['_certificateUrl'] ?? null,
      certificate_generated_at: verification['_certificateGeneratedAt']?.toISOString() ?? null,
      parties_included: verification['_partiesIncluded'],
      documents_included: verification['_documentsIncluded'],
      mono_accounts_included: verification['_monoAccountsIncluded'],
      created_at: verification['_audit'].createdAt.toISOString(),
      updated_at: verification['_audit'].updatedAt.toISOString(),
    }
  }
}

