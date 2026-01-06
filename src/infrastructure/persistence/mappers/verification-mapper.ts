/**
 * Verification Mapper
 *
 * Maps between Verification aggregate and Supabase verifications table.
 * Handles the complexity of nested entities (results, fraud signals)
 * and status enum translation between domain and database.
 */

import { Verification } from '@/domain/verification/aggregates/verification'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { VerificationStatus, type VerificationStatusType } from '@/domain/verification/value-objects/verification-status'
import { VerificationResult, type VerificationStepType } from '@/domain/verification/entities/verification-result'
import { FraudSignal, type FraudSignalType } from '@/domain/verification/entities/fraud-signal'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { VerificationTier, type VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import { RiskLevel, type RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { EntityId } from '@/domain/shared/entities/entity'
import type { AuditInfo } from '@/domain/shared/entities/aggregate-root'

/**
 * Database status values (from Supabase enum)
 */
type DbVerificationStatus =
  | 'pending'
  | 'processing'
  | 'pre_verified'
  | 'awaiting_bank'
  | 'bank_confirmed'
  | 'awaiting_sponsor'
  | 'fully_verified'
  | 'failed'
  | 'expired'

/**
 * Database row type for verifications table
 */
export interface VerificationPersistenceData {
  id: string
  document_id: string
  user_id: string
  tier: string
  status: DbVerificationStatus
  ai_verified_at: string | null
  ai_confidence: number | null
  ai_result: AIResultJson | null
  bank_sent_at: string | null
  bank_verified_at: string | null
  bank_result: BankResultJson | null
  bank_reference: string | null
  risk_level: string
  risk_score: number | null
  fraud_signals: FraudSignalJson[]
  certificate_id: string | null
  certificate_url: string | null
  certificate_generated_at: string | null
  expires_at: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
}

/**
 * JSON structure for AI verification results
 */
interface AIResultJson {
  confidence?: number
  extractedData?: Record<string, unknown>
  issues?: DetectedIssueJson[]
  rawText?: string
  processingTimeMs?: number
}

/**
 * JSON structure for bank verification results
 */
interface BankResultJson {
  accountVerified?: boolean
  balanceVerified?: boolean
  accountNumber?: string
  bankName?: string
  balance?: number
  currency?: string
  statementData?: Record<string, unknown>
  processingTimeMs?: number
}

/**
 * JSON structure for detected issues
 */
interface DetectedIssueJson {
  type: string
  description: string
  severity: string
}

/**
 * JSON structure for fraud signals
 */
interface FraudSignalJson {
  id?: string
  signalType: string
  severity: string
  description: string
  evidence?: Record<string, unknown>
  detectedAt?: string
  source?: string
}

/**
 * Map database status to domain status
 */
function mapDbStatusToDomain(dbStatus: DbVerificationStatus): VerificationStatusType {
  const statusMap: Record<DbVerificationStatus, VerificationStatusType> = {
    pending: 'pending',
    processing: 'in_progress',
    pre_verified: 'ai_complete',
    awaiting_bank: 'ai_complete',
    bank_confirmed: 'bank_complete',
    awaiting_sponsor: 'bank_complete',
    fully_verified: 'verified',
    failed: 'rejected',
    expired: 'expired',
  }
  return statusMap[dbStatus] || 'pending'
}

/**
 * Map domain status to database status
 */
function mapDomainStatusToDb(domainStatus: VerificationStatusType): DbVerificationStatus {
  const statusMap: Record<VerificationStatusType, DbVerificationStatus> = {
    pending: 'pending',
    in_progress: 'processing',
    ai_complete: 'pre_verified',
    bank_complete: 'bank_confirmed',
    identity_complete: 'bank_confirmed', // No direct equivalent
    verified: 'fully_verified',
    rejected: 'failed',
    expired: 'expired',
    cancelled: 'failed', // Map cancelled to failed in DB
  }
  return statusMap[domainStatus] || 'pending'
}

/**
 * Mapper for Verification aggregate
 */
export class VerificationMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: VerificationPersistenceData): Verification | null {
    try {
      // Create IDs
      const verificationId = VerificationId.fromString(row.id)
      const userId = UserId.fromString(row.user_id)
      const documentId = { value: row.document_id }

      // Map status
      const status = VerificationStatus.fromString(mapDbStatusToDomain(row.status))

      // Map tier
      const tier = VerificationTier.fromString(row.tier as VerificationTierType)

      // Map risk level
      const riskLevel = RiskLevel.fromString(row.risk_level as RiskLevelType)

      // Build verification results from AI and bank data
      const results = this.buildResultsFromRow(row)

      // Map fraud signals
      const fraudSignals = this.mapFraudSignals(row.fraud_signals || [])

      // Calculate trust score from AI confidence
      const trustScore = row.ai_confidence ? TrustScore.fromNumber(row.ai_confidence) : null

      // Build audit info
      const audit: AuditInfo = {
        createdAt: new Date(row.created_at),
        createdBy: row.user_id,
        updatedAt: new Date(row.updated_at),
        updatedBy: row.user_id,
      }

      return Verification.reconstitute({
        id: verificationId,
        documentId,
        userId,
        tier,
        status,
        trustScore,
        riskLevel,
        results,
        fraudSignals,
        rejectionReason: row.status === 'failed' ? 'Verification failed' : null,
        certificateId: row.certificate_id,
        expiresAt: row.expires_at ? new Date(row.expires_at) : null,
        audit,
        version: 1,
      })
    } catch (error) {
      console.error('Failed to map verification to domain:', error)
      return null
    }
  }

  /**
   * Build verification results from row data
   */
  private static buildResultsFromRow(row: VerificationPersistenceData): VerificationResult[] {
    const results: VerificationResult[] = []

    // AI result
    if (row.ai_verified_at && row.ai_result) {
      const confidence = row.ai_confidence ?? 0
      results.push(
        VerificationResult.reconstitute({
          id: EntityId.generate(),
          stepType: 'ai_analysis' as VerificationStepType,
          success: confidence >= 50,
          confidence: TrustScore.fromNumber(confidence),
          rawData: row.ai_result as Record<string, unknown>,
          executedAt: new Date(row.ai_verified_at),
          durationMs: row.ai_result.processingTimeMs ?? 0,
        })
      )
    }

    // Bank result
    if (row.bank_verified_at && row.bank_result) {
      const bankConfidence = row.bank_result.balanceVerified ? 95 : 50
      results.push(
        VerificationResult.reconstitute({
          id: EntityId.generate(),
          stepType: 'bank_statement_fetch' as VerificationStepType,
          success: !!row.bank_result.accountVerified,
          confidence: TrustScore.fromNumber(bankConfidence),
          rawData: row.bank_result as Record<string, unknown>,
          executedAt: new Date(row.bank_verified_at),
          durationMs: row.bank_result.processingTimeMs ?? 0,
        })
      )
    }

    return results
  }

  /**
   * Map fraud signal JSON to domain entities
   */
  private static mapFraudSignals(signals: FraudSignalJson[]): FraudSignal[] {
    return signals
      .map((signal) => {
        try {
          return FraudSignal.reconstitute({
            id: signal.id ? EntityId.fromString(signal.id) : EntityId.generate(),
            signalType: signal.signalType as FraudSignalType,
            severity: RiskLevel.fromString(signal.severity as RiskLevelType),
            description: signal.description,
            evidence: signal.evidence,
            detectedAt: signal.detectedAt ? new Date(signal.detectedAt) : new Date(),
            source: signal.source ?? 'system',
          })
        } catch {
          return null
        }
      })
      .filter((s): s is FraudSignal => s !== null)
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(verification: Verification): Omit<VerificationPersistenceData, 'created_at' | 'updated_at'> {
    const aiResult = verification.results.find((r) => r.isAIResult())
    const bankResult = verification.results.find((r) => r.isBankResult())

    return {
      id: verification.id.value,
      document_id: verification.documentId.value,
      user_id: verification.userId.value,
      tier: verification.tier.value,
      status: mapDomainStatusToDb(verification.status.value),
      ai_verified_at: aiResult?.executedAt.toISOString() ?? null,
      ai_confidence: verification.trustScore?.value ?? null,
      ai_result: aiResult?.rawData as AIResultJson ?? null,
      bank_sent_at: null,
      bank_verified_at: bankResult?.executedAt.toISOString() ?? null,
      bank_result: bankResult?.rawData as BankResultJson ?? null,
      bank_reference: null,
      risk_level: verification.riskLevel.value,
      risk_score: Math.round((1 - (verification.trustScore?.value ?? 100) / 100) * 100),
      fraud_signals: this.mapFraudSignalsToJson(verification.fraudSignals),
      certificate_id: verification.certificateId,
      certificate_url: null,
      certificate_generated_at: null,
      expires_at: verification.expiresAt?.toISOString() ?? null,
      completed_at: verification.status.isSuccessful() ? new Date().toISOString() : null,
    }
  }

  /**
   * Convert domain aggregate to database row for update
   */
  static toUpdate(verification: Verification): Partial<VerificationPersistenceData> {
    const aiResult = verification.results.find((r) => r.isAIResult())
    const bankResult = verification.results.find((r) => r.isBankResult())

    return {
      status: mapDomainStatusToDb(verification.status.value),
      ai_verified_at: aiResult?.executedAt.toISOString() ?? null,
      ai_confidence: verification.trustScore?.value ?? null,
      ai_result: aiResult?.rawData as AIResultJson ?? null,
      bank_verified_at: bankResult?.executedAt.toISOString() ?? null,
      bank_result: bankResult?.rawData as BankResultJson ?? null,
      risk_level: verification.riskLevel.value,
      risk_score: Math.round((1 - (verification.trustScore?.value ?? 100) / 100) * 100),
      fraud_signals: this.mapFraudSignalsToJson(verification.fraudSignals),
      certificate_id: verification.certificateId,
      expires_at: verification.expiresAt?.toISOString() ?? null,
      completed_at: verification.status.isSuccessful() ? new Date().toISOString() : null,
    }
  }

  /**
   * Convert fraud signals to JSON for storage
   */
  private static mapFraudSignalsToJson(signals: readonly FraudSignal[]): FraudSignalJson[] {
    return signals.map((signal) => ({
      id: signal.id.value,
      signalType: signal.signalType,
      severity: signal.severity.value,
      description: signal.description,
      evidence: signal.evidence,
      detectedAt: signal.detectedAt.toISOString(),
      source: signal.source,
    }))
  }
}
