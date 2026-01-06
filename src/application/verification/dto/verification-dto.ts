/**
 * Verification DTOs
 *
 * Read models for verification API responses.
 */

import type { VerificationStatusType } from '@/domain/verification/value-objects/verification-status'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'

/**
 * Full verification details
 */
export interface VerificationDTO {
  id: string
  documentId: string
  userId: string
  tier: VerificationTierType
  status: VerificationStatusType
  trustScore: number | null
  riskLevel: RiskLevelType

  // Verification results
  results: VerificationResultDTO[]

  // Fraud detection
  fraudSignals: FraudSignalDTO[]
  hasCriticalFraud: boolean

  // Certificate
  certificateId: string | null

  // Expiry
  expiresAt: string | null
  isExpired: boolean

  // Timestamps
  createdAt: string
  completedAt: string | null
}

/**
 * Summary for list views
 */
export interface VerificationSummaryDTO {
  id: string
  documentId: string
  tier: VerificationTierType
  status: VerificationStatusType
  trustScore: number | null
  riskLevel: RiskLevelType
  hasFraudSignals: boolean
  createdAt: string
  completedAt: string | null
}

/**
 * Individual verification step result
 */
export interface VerificationResultDTO {
  id: string
  stepType: string
  success: boolean
  confidence: number
  executedAt: string
  durationMs: number
  errorMessage: string | null
}

/**
 * Fraud signal detected during verification
 */
export interface FraudSignalDTO {
  id: string
  signalType: string
  severity: RiskLevelType
  description: string
  evidence: Record<string, unknown> | null
  detectedAt: string
  source: string
}

/**
 * Quick status check response
 */
export interface VerificationStatusDTO {
  verificationId: string
  documentId: string
  status: VerificationStatusType
  tier: VerificationTierType
  trustScore: number | null
  isComplete: boolean
  isFailed: boolean
  isPending: boolean
}

/**
 * Admin/statistics response
 */
export interface VerificationStatisticsDTO {
  total: number
  verified: number
  rejected: number
  pending: number
  expired: number
  averageTrustScore: number

  // By tier breakdown
  byTier: {
    ai_only: number
    bank_confirmed: number
    full: number
  }

  // By risk level breakdown
  byRiskLevel: {
    low: number
    medium: number
    high: number
    critical: number
  }

  // Fraud stats
  fraudSignalsDetected: number
  criticalFraudCount: number

  // Time period
  periodStart: string
  periodEnd: string
}

/**
 * Manual review queue item
 */
export interface PendingReviewDTO {
  verificationId: string
  documentId: string
  userId: string
  riskLevel: RiskLevelType
  fraudSignals: FraudSignalDTO[]
  trustScore: number | null
  createdAt: string
  waitingTime: string // Human-readable duration
}
