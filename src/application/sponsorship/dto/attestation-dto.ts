/**
 * Attestation DTOs
 *
 * Data Transfer Objects for attestation API responses.
 */

import type { AttestationStatusType } from '@/domain/sponsorship/value-objects/attestation-status'
import type { FraudCheckStatusType } from '@/domain/sponsorship/value-objects/fraud-check-status'

/**
 * Full attestation details
 */
export interface AttestationDTO {
  id: string
  sponsorshipId: string
  documentId: string
  sponsorId: string
  studentId: string

  // Status
  status: AttestationStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'

  // Fraud detection
  fraudStatus: FraudCheckStatusType
  fraudStatusLabel: string
  isFlagged: boolean
  flagReasons: string[]

  // Signature
  signedAt: string | null
  signatureType: 'electronic' | 'digital' | null
  signatureData: string | null
  ipAddress: string | null
  isSigned: boolean

  // Review info
  reviewedBy: string | null
  reviewedAt: string | null
  reviewNotes: string | null
  isReviewed: boolean

  // Validity
  expiresAt: string | null
  isExpired: boolean
  isValid: boolean

  // Timestamps
  createdAt: string
  updatedAt: string

  // Display helpers
  canSign: boolean
  canApprove: boolean
  canReject: boolean
  needsReview: boolean
}

/**
 * Summary for list views
 */
export interface AttestationSummaryDTO {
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
}

/**
 * Attestation with document info
 */
export interface AttestationWithDocumentDTO extends AttestationDTO {
  document: {
    id: string
    name: string
    type: string
    description: string | null
  }
}

/**
 * Attestation statistics
 */
export interface AttestationStatisticsDTO {
  total: number
  pending: number
  signed: number
  approved: number
  rejected: number
  revoked: number

  // Fraud stats
  flaggedCount: number
  flagRate: number

  // By status breakdown
  byStatus: Record<AttestationStatusType, number>

  // Review queue
  needingReview: number
  averageReviewTimeHours: number | null
}

/**
 * Paginated attestations result
 */
export interface PaginatedAttestationsDTO {
  attestations: AttestationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Attestation for signing page
 */
export interface AttestationForSigningDTO {
  id: string
  sponsorshipId: string
  documentId: string
  document: {
    id: string
    name: string
    type: string
    description: string | null
    previewUrl: string | null
  }
  student: {
    id: string
    name: string
    email: string
  }
  sponsor: {
    id: string
    name: string
    email: string
    relationship: string
    relationshipLabel: string
  }
  attestationStatement: string
  expiresAt: string | null
  isExpired: boolean
  canSign: boolean
}

/**
 * Review queue item for admin
 */
export interface AttestationReviewQueueDTO {
  id: string
  sponsorshipId: string
  documentId: string
  sponsorId: string
  studentId: string
  status: AttestationStatusType
  fraudStatus: FraudCheckStatusType
  flagReasons: string[]
  signedAt: string | null
  createdAt: string
  waitingTime: string
  priority: 'low' | 'medium' | 'high' | 'critical'
}

// Helper functions

export function getAttestationStatusLabel(status: AttestationStatusType): string {
  const labels: Record<AttestationStatusType, string> = {
    pending: 'Pending Signature',
    signed: 'Signed',
    approved: 'Approved',
    rejected: 'Rejected',
    flagged: 'Under Review',
    expired: 'Expired',
  }
  return labels[status] || status
}

export function getAttestationStatusColor(
  status: AttestationStatusType
): 'green' | 'gray' | 'yellow' | 'red' | 'blue' {
  const colors: Record<AttestationStatusType, 'green' | 'gray' | 'yellow' | 'red' | 'blue'> = {
    pending: 'yellow',
    signed: 'blue',
    approved: 'green',
    rejected: 'red',
    flagged: 'yellow',
    expired: 'gray',
  }
  return colors[status] || 'gray'
}

export function getFraudStatusLabel(status: FraudCheckStatusType): string {
  const labels: Record<FraudCheckStatusType, string> = {
    pending: 'Pending Check',
    passed: 'Passed',
    flagged: 'Flagged',
    cleared: 'Manually Cleared',
    blocked: 'Blocked',
  }
  return labels[status] || status
}

export function calculateWaitingTime(createdAt: Date): string {
  const now = new Date()
  const diff = now.getTime() - createdAt.getTime()

  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return `${days} day${days !== 1 ? 's' : ''}`
  }
  if (hours > 0) {
    return `${hours} hour${hours !== 1 ? 's' : ''}`
  }

  const minutes = Math.floor(diff / (1000 * 60))
  return `${minutes} minute${minutes !== 1 ? 's' : ''}`
}

export function determinePriority(
  fraudStatus: FraudCheckStatusType,
  waitingHours: number
): 'low' | 'medium' | 'high' | 'critical' {
  if (fraudStatus === 'blocked') return 'critical'
  if (fraudStatus === 'flagged' && waitingHours > 24) return 'critical'
  if (fraudStatus === 'flagged') return 'high'
  if (waitingHours > 48) return 'high'
  if (waitingHours > 24) return 'medium'
  return 'low'
}
