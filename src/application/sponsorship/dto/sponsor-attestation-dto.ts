/**
 * Sponsor Attestation DTOs
 *
 * Data Transfer Objects for sponsor attestation views that include student and document information.
 */

import type { AttestationStatusType } from '@/domain/sponsorship/value-objects/attestation-status'
import type { FraudCheckStatusType } from '@/domain/sponsorship/value-objects/fraud-check-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

/**
 * Attestation summary with student and document information for sponsor views
 */
export interface SponsorAttestationSummaryDTO {
  // Attestation info
  id: string
  sponsorshipId: string
  documentId: string
  status: AttestationStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'
  fraudStatus: FraudCheckStatusType
  isFlagged: boolean
  isSigned: boolean
  signedAt: string | null
  expiresAt: string | null
  createdAt: string
  needsReview: boolean

  // Document info
  documentTitle: string
  documentType: DocumentTypeValue

  // Student info
  studentId: string
  studentName: string
  studentEmail: string
}

