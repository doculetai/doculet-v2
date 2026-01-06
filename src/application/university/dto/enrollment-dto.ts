/**
 * Enrollment DTOs
 *
 * Data Transfer Objects for enrollment API responses.
 */

import type { EnrollmentStatusType } from '@/domain/university/value-objects/enrollment-status'
import type { IntakeDTO } from './application-dto'

/**
 * Full enrollment details
 */
export interface EnrollmentDTO {
  id: string
  studentId: string
  universityId: string
  programId: string
  applicationId: string

  // Intake info
  intake: IntakeDTO

  // Status
  status: EnrollmentStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'

  // Graduation
  expectedGraduationDate: string | null

  // Funding verifications
  fundingVerifications: FundingVerificationDTO[]
  totalVerifiedCents: number
  totalVerifiedFormatted: string

  // Timeline
  activatedAt: string | null
  completedAt: string | null
  withdrawnAt: string | null

  // Deferral
  deferredTo: IntakeDTO | null
  suspensionReason: string | null

  // Timestamps
  createdAt: string
  updatedAt: string

  // Display helpers
  isActive: boolean
  canDefer: boolean
  canWithdraw: boolean
  needsFundingVerification: boolean
}

/**
 * Summary for list views
 */
export interface EnrollmentSummaryDTO {
  id: string
  studentId: string
  universityId: string
  programId: string
  intake: IntakeDTO
  status: EnrollmentStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'
  activatedAt: string | null
  expectedGraduationDate: string | null
  isActive: boolean
}

/**
 * Funding verification record
 */
export interface FundingVerificationDTO {
  verificationId: string
  termCovered: string
  verifiedAmountCents: number
  verifiedAmountFormatted: string
  requiredAmountCents: number
  requiredAmountFormatted: string
  coverage: number
  verifiedAt: string
}

/**
 * Enrollment statistics
 */
export interface EnrollmentStatisticsDTO {
  total: number
  byStatus: Record<EnrollmentStatusType, number>
  activeCount: number
  completionRate: number
  withdrawalRate: number

  // By intake
  currentIntakeCount: number
  upcomingIntakeCount: number
}

/**
 * Paginated enrollments result
 */
export interface PaginatedEnrollmentsDTO {
  enrollments: EnrollmentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// Helper functions

export function getEnrollmentStatusLabel(status: EnrollmentStatusType): string {
  const labels: Record<EnrollmentStatusType, string> = {
    pending: 'Pending',
    active: 'Active',
    completed: 'Completed',
    withdrawn: 'Withdrawn',
    deferred: 'Deferred',
    suspended: 'Suspended',
  }
  return labels[status] || status
}

export function getEnrollmentStatusColor(
  status: EnrollmentStatusType
): 'green' | 'gray' | 'yellow' | 'red' | 'blue' {
  const colors: Record<EnrollmentStatusType, 'green' | 'gray' | 'yellow' | 'red' | 'blue'> = {
    pending: 'yellow',
    active: 'green',
    completed: 'green',
    withdrawn: 'gray',
    deferred: 'yellow',
    suspended: 'red',
  }
  return colors[status] || 'gray'
}

export function formatCurrency(amountCents: number, currency: string = 'USD'): string {
  const amount = amountCents / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

export function calculateVerificationCoverage(verified: number, required: number): number {
  if (required <= 0) return 100
  return Math.min(100, Math.round((verified / required) * 100))
}
