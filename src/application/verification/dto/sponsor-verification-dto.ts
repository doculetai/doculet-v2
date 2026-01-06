/**
 * Sponsor Verification DTOs
 *
 * Data Transfer Objects for sponsor verification views that include student information.
 */

import type { VerificationStatusType } from '@/domain/verification/value-objects/verification-status'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

/**
 * Verification summary with student information for sponsor views
 */
export interface SponsorVerificationSummaryDTO {
  // Verification info
  id: string
  documentId: string
  documentTitle: string
  documentType: DocumentTypeValue
  tier: VerificationTierType
  status: VerificationStatusType
  trustScore: number | null
  riskLevel: RiskLevelType
  hasFraudSignals: boolean
  createdAt: string
  completedAt: string | null

  // Student info
  studentId: string
  studentName: string
  studentEmail: string

  // Estimated cost (for sponsor approval workflow)
  estimatedCost?: number
}

