/**
 * Program DTOs
 *
 * Data Transfer Objects for program API responses.
 */

import type { ProgramTypeValue } from '@/domain/university/value-objects/program-type'
import type { IntakeDTO, FundingRequirementDTO } from './application-dto'

/**
 * Full program details
 */
export interface ProgramDTO {
  id: string
  universityId: string
  name: string
  code: string
  type: ProgramTypeValue
  typeLabel: string
  department: string
  description: string | null

  // Funding
  fundingRequirement: FundingRequirementDTO

  // Intakes
  availableIntakes: IntakeDTO[]
  applicationDeadlines: Record<string, string>

  // Status
  isActive: boolean

  // Timestamps
  createdAt: string
  updatedAt: string

  // Display helpers
  hasOpenIntakes: boolean
  nextDeadline: ApplicationDeadlineDTO | null
}

/**
 * Summary for list views
 */
export interface ProgramSummaryDTO {
  id: string
  universityId: string
  name: string
  code: string
  type: ProgramTypeValue
  typeLabel: string
  department: string
  tuitionFormatted: string
  availableIntakeCount: number
  isActive: boolean
  hasOpenIntakes: boolean
}

/**
 * Application deadline info
 */
export interface ApplicationDeadlineDTO {
  intake: IntakeDTO
  deadline: string
  daysRemaining: number
  isExpired: boolean
}

/**
 * Program search result
 */
export interface ProgramSearchResultDTO extends ProgramSummaryDTO {
  universityName: string
  matchScore: number
}

/**
 * Paginated programs result
 */
export interface PaginatedProgramsDTO {
  programs: ProgramSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// Helper functions

export function getProgramTypeLabel(type: ProgramTypeValue): string {
  const labels: Record<ProgramTypeValue, string> = {
    undergraduate: 'Undergraduate',
    masters: "Master's",
    phd: 'PhD',
    certificate: 'Certificate',
    diploma: 'Diploma',
    professional: 'Professional',
  }
  return labels[type] || type
}

export function formatCurrency(amountCents: number, currency: string = 'USD'): string {
  const amount = amountCents / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

export function formatDeadline(
  deadline: Date,
  intake: IntakeDTO
): ApplicationDeadlineDTO {
  const now = new Date()
  const diff = deadline.getTime() - now.getTime()
  const daysRemaining = Math.ceil(diff / (1000 * 60 * 60 * 24))

  return {
    intake,
    deadline: deadline.toISOString(),
    daysRemaining,
    isExpired: daysRemaining < 0,
  }
}

export function getNextOpenDeadline(
  deadlines: Map<string, Date>,
  availableIntakes: IntakeDTO[]
): ApplicationDeadlineDTO | null {
  const now = new Date()
  let nextDeadline: { intake: IntakeDTO; deadline: Date } | null = null

  for (const intake of availableIntakes) {
    const deadlineDate = deadlines.get(intake.key)
    if (!deadlineDate) continue
    if (deadlineDate < now) continue

    if (!nextDeadline || deadlineDate < nextDeadline.deadline) {
      nextDeadline = { intake, deadline: deadlineDate }
    }
  }

  if (!nextDeadline) return null

  return formatDeadline(nextDeadline.deadline, nextDeadline.intake)
}
