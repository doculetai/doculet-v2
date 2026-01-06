/**
 * Application DTOs
 *
 * Data Transfer Objects for university application API responses.
 */

import type { ApplicationStatusType } from '@/domain/university/value-objects/application-status'

/**
 * Full application details
 */
export interface ApplicationDTO {
  id: string
  studentId: string
  universityId: string
  programId: string

  // Intake info
  intake: IntakeDTO

  // Status
  status: ApplicationStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'

  // Documents
  attachedDocumentIds: string[]
  documentCount: number

  // Funding
  verifiedFundsCents: number | null
  verifiedFundsFormatted: string | null
  fundingRequirement: FundingRequirementDTO | null
  fundingGap: number | null
  fundingProgress: number

  // Notes
  notes: ApplicationNoteDTO[]

  // Timeline
  submittedAt: string | null
  reviewStartedAt: string | null
  reviewedBy: string | null
  decidedAt: string | null
  decisionReason: string | null
  enrollmentDeadline: string | null
  conditions: string | null

  // Timestamps
  createdAt: string
  updatedAt: string

  // Display helpers
  canSubmit: boolean
  canWithdraw: boolean
  isDecided: boolean
  daysUntilDeadline: number | null
}

/**
 * Summary for list views
 */
export interface ApplicationSummaryDTO {
  id: string
  studentId: string
  universityId: string
  programId: string
  intake: IntakeDTO
  status: ApplicationStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'
  documentCount: number
  fundingProgress: number
  submittedAt: string | null
  decidedAt: string | null
  createdAt: string
}

/**
 * Intake representation
 */
export interface IntakeDTO {
  season: 'fall' | 'spring' | 'summer' | 'winter'
  year: number
  label: string
  key: string
}

/**
 * Funding requirement details
 */
export interface FundingRequirementDTO {
  tuitionCents: number
  livingExpensesCents: number
  healthInsuranceCents: number
  booksCents: number
  transportationCents: number
  otherCents: number
  totalCents: number
  totalFormatted: string
  period: 'per_semester' | 'per_year' | 'total'
  periodLabel: string
  programDurationMonths: number
}

/**
 * Application note
 */
export interface ApplicationNoteDTO {
  id: string
  content: string
  createdBy: string
  createdAt: string
  isInternal: boolean
}

/**
 * Application statistics
 */
export interface ApplicationStatisticsDTO {
  total: number
  byStatus: Record<ApplicationStatusType, number>
  pendingReview: number
  acceptanceRate: number
  averageProcessingDays: number | null

  // Recent activity
  submittedThisWeek: number
  decidedThisWeek: number
}

/**
 * Paginated applications result
 */
export interface PaginatedApplicationsDTO {
  applications: ApplicationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// Helper functions

export function getApplicationStatusLabel(status: ApplicationStatusType): string {
  const labels: Record<ApplicationStatusType, string> = {
    draft: 'Draft',
    submitted: 'Submitted',
    under_review: 'Under Review',
    documents_requested: 'Documents Requested',
    waitlisted: 'Waitlisted',
    accepted: 'Accepted',
    rejected: 'Rejected',
    enrolled: 'Enrolled',
    withdrawn: 'Withdrawn',
  }
  return labels[status] || status
}

export function getApplicationStatusColor(
  status: ApplicationStatusType
): 'green' | 'gray' | 'yellow' | 'red' | 'blue' {
  const colors: Record<ApplicationStatusType, 'green' | 'gray' | 'yellow' | 'red' | 'blue'> = {
    draft: 'gray',
    submitted: 'blue',
    under_review: 'yellow',
    documents_requested: 'yellow',
    waitlisted: 'blue',
    accepted: 'green',
    rejected: 'red',
    enrolled: 'green',
    withdrawn: 'gray',
  }
  return colors[status] || 'gray'
}

export function formatIntake(season: string, year: number): IntakeDTO {
  const seasonLabels: Record<string, string> = {
    fall: 'Fall',
    spring: 'Spring',
    summer: 'Summer',
    winter: 'Winter',
  }

  return {
    season: season as 'fall' | 'spring' | 'summer' | 'winter',
    year,
    label: `${seasonLabels[season] || season} ${year}`,
    key: `${season}-${year}`,
  }
}

export function formatCurrency(amountCents: number, currency: string = 'USD'): string {
  const amount = amountCents / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

export function calculateFundingProgress(verifiedCents: number | null, requiredCents: number): number {
  if (!verifiedCents || requiredCents <= 0) return 0
  return Math.min(100, Math.round((verifiedCents / requiredCents) * 100))
}

export function calculateDaysUntilDeadline(deadline: Date | null): number | null {
  if (!deadline) return null
  const now = new Date()
  const diff = deadline.getTime() - now.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}
