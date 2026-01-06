/**
 * Verification Test Fixtures
 *
 * Provides test data factories for verifications across all types and states.
 */

import { generateTestId } from '@/test'

export type VerificationType = 'ai' | 'manual' | 'hybrid'
export type VerificationStatus = 'pending' | 'in_progress' | 'verified' | 'rejected' | 'expired'
export type VerificationTier = 'basic' | 'standard' | 'premium'
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'

export interface TestVerification {
  id: string
  documentId: string
  userId: string
  verificationType: VerificationType
  tier: VerificationTier
  status: VerificationStatus
  trustScore?: number
  riskLevel?: RiskLevel
  fraudScore?: number
  completedAt?: Date
  rejectedAt?: Date
  rejectionReason?: string
  metadata?: Record<string, unknown>
  createdAt: Date
  updatedAt: Date
}

/**
 * Base verification factory
 */
function createBaseVerification(overrides: Partial<TestVerification> = {}): TestVerification {
  const now = new Date()
  const id = overrides.id ?? generateTestId()
  const documentId = overrides.documentId ?? generateTestId('doc')
  const userId = overrides.userId ?? generateTestId('user')
  
  return {
    id,
    documentId,
    userId,
    verificationType: overrides.verificationType ?? 'ai',
    tier: overrides.tier ?? 'standard',
    status: overrides.status ?? 'pending',
    trustScore: overrides.trustScore,
    riskLevel: overrides.riskLevel,
    fraudScore: overrides.fraudScore,
    completedAt: overrides.completedAt,
    rejectedAt: overrides.rejectedAt,
    rejectionReason: overrides.rejectionReason,
    metadata: overrides.metadata,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  }
}

/**
 * AI verification fixtures
 */
export const AIVerificationFixtures = {
  /**
   * Pending AI verification
   */
  pending: (overrides: Partial<TestVerification> = {}): TestVerification => {
    return createBaseVerification({
      verificationType: 'ai',
      status: 'pending',
      ...overrides,
    })
  },

  /**
   * In-progress AI verification
   */
  inProgress: (overrides: Partial<TestVerification> = {}): TestVerification => {
    return createBaseVerification({
      verificationType: 'ai',
      status: 'in_progress',
      ...overrides,
    })
  },

  /**
   * Verified with high trust score
   */
  verifiedHighTrust: (overrides: Partial<TestVerification> = {}): TestVerification => {
    const now = new Date()
    return createBaseVerification({
      verificationType: 'ai',
      status: 'verified',
      trustScore: overrides.trustScore ?? 95,
      riskLevel: overrides.riskLevel ?? 'low',
      fraudScore: overrides.fraudScore ?? 5,
      completedAt: overrides.completedAt ?? now,
      metadata: {
        confidence: 0.95,
        checks: {
          documentAuthenticity: true,
          dataConsistency: true,
          fraudIndicators: false,
        },
        ...overrides.metadata,
      },
      ...overrides,
    })
  },

  /**
   * Verified with medium trust score
   */
  verifiedMediumTrust: (overrides: Partial<TestVerification> = {}): TestVerification => {
    const now = new Date()
    return createBaseVerification({
      verificationType: 'ai',
      status: 'verified',
      trustScore: overrides.trustScore ?? 75,
      riskLevel: overrides.riskLevel ?? 'medium',
      fraudScore: overrides.fraudScore ?? 25,
      completedAt: overrides.completedAt ?? now,
      metadata: {
        confidence: 0.75,
        checks: {
          documentAuthenticity: true,
          dataConsistency: true,
          fraudIndicators: true,
        },
        ...overrides.metadata,
      },
      ...overrides,
    })
  },

  /**
   * Rejected verification
   */
  rejected: (overrides: Partial<TestVerification> = {}): TestVerification => {
    const now = new Date()
    return createBaseVerification({
      verificationType: 'ai',
      status: 'rejected',
      trustScore: overrides.trustScore ?? 30,
      riskLevel: overrides.riskLevel ?? 'high',
      fraudScore: overrides.fraudScore ?? 70,
      rejectedAt: overrides.rejectedAt ?? now,
      rejectionReason: overrides.rejectionReason ?? 'High fraud risk detected',
      metadata: {
        confidence: 0.30,
        checks: {
          documentAuthenticity: false,
          dataConsistency: false,
          fraudIndicators: true,
        },
        ...overrides.metadata,
      },
      ...overrides,
    })
  },
}

/**
 * Manual verification fixtures
 */
export const ManualVerificationFixtures = {
  /**
   * Pending manual review
   */
  pendingReview: (overrides: Partial<TestVerification> = {}): TestVerification => {
    return createBaseVerification({
      verificationType: 'manual',
      status: 'pending',
      metadata: {
        requiresReview: true,
        reviewReason: 'Complex case requiring human review',
        ...overrides.metadata,
      },
      ...overrides,
    })
  },

  /**
   * In-progress manual verification
   */
  inProgress: (overrides: Partial<TestVerification> = {}): TestVerification => {
    return createBaseVerification({
      verificationType: 'manual',
      status: 'in_progress',
      metadata: {
        assignedTo: 'admin-123',
        reviewStartedAt: new Date().toISOString(),
        ...overrides.metadata,
      },
      ...overrides,
    })
  },

  /**
   * Manually verified
   */
  verified: (overrides: Partial<TestVerification> = {}): TestVerification => {
    const now = new Date()
    return createBaseVerification({
      verificationType: 'manual',
      status: 'verified',
      trustScore: overrides.trustScore ?? 90,
      riskLevel: overrides.riskLevel ?? 'low',
      completedAt: overrides.completedAt ?? now,
      metadata: {
        reviewedBy: 'admin-123',
        reviewNotes: 'Document verified by admin review',
        ...overrides.metadata,
      },
      ...overrides,
    })
  },
}

/**
 * Premium tier verification fixtures
 */
export const PremiumVerificationFixtures = {
  /**
   * Premium verified verification
   */
  verified: (overrides: Partial<TestVerification> = {}): TestVerification => {
    const now = new Date()
    return createBaseVerification({
      verificationType: 'hybrid',
      tier: 'premium',
      status: 'verified',
      trustScore: overrides.trustScore ?? 98,
      riskLevel: overrides.riskLevel ?? 'low',
      fraudScore: overrides.fraudScore ?? 2,
      completedAt: overrides.completedAt ?? now,
      metadata: {
        enhancedChecks: true,
        bankVerification: true,
        identityVerification: true,
        ...overrides.metadata,
      },
      ...overrides,
    })
  },
}

/**
 * Get all test verifications
 */
export function getAllTestVerifications(): TestVerification[] {
  return [
    AIVerificationFixtures.pending(),
    AIVerificationFixtures.inProgress(),
    AIVerificationFixtures.verifiedHighTrust(),
    AIVerificationFixtures.verifiedMediumTrust(),
    AIVerificationFixtures.rejected(),
    ManualVerificationFixtures.pendingReview(),
    ManualVerificationFixtures.inProgress(),
    ManualVerificationFixtures.verified(),
    PremiumVerificationFixtures.verified(),
  ]
}

/**
 * Get test verifications for a specific user
 */
export function getTestVerificationsForUser(userId: string): TestVerification[] {
  return [
    AIVerificationFixtures.pending({ userId }),
    AIVerificationFixtures.verifiedHighTrust({ userId }),
    ManualVerificationFixtures.pendingReview({ userId }),
  ]
}

/**
 * Get test verifications for a specific document
 */
export function getTestVerificationsForDocument(documentId: string): TestVerification[] {
  return [
    AIVerificationFixtures.pending({ documentId }),
    AIVerificationFixtures.verifiedHighTrust({ documentId }),
  ]
}

