/**
 * Sponsorship DTOs
 *
 * Data Transfer Objects for sponsorship API responses.
 */

import type { SponsorshipStatusType } from '@/domain/sponsorship/value-objects/sponsorship-status'
import type { SponsorRelationshipType } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import type { FraudCheckStatusType } from '@/domain/sponsorship/value-objects/fraud-check-status'

/**
 * Full sponsorship details
 */
export interface SponsorshipDTO {
  id: string
  studentId: string
  sponsorId: string

  // Relationship info
  relationship: SponsorRelationshipType
  relationshipLabel: string

  // Status
  status: SponsorshipStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'

  // Commitment (optional)
  commitment: CommitmentDTO | null

  // Fraud detection
  fraudStatus: FraudCheckStatusType
  isFlagged: boolean

  // Invitation reference
  invitationId: string | null

  // Notes
  notes: string | null

  // Timestamps
  createdAt: string
  updatedAt: string

  // Display helpers
  isActive: boolean
  canTerminate: boolean
  canCreateAttestation: boolean
}

/**
 * Summary for list views
 */
export interface SponsorshipSummaryDTO {
  id: string
  studentId: string
  sponsorId: string
  relationship: SponsorRelationshipType
  relationshipLabel: string
  status: SponsorshipStatusType
  statusLabel: string
  statusColor: 'green' | 'gray' | 'yellow' | 'red' | 'blue'
  commitment: CommitmentDTO | null
  isFlagged: boolean
  createdAt: string
  isActive: boolean
}

/**
 * Commitment amount representation
 */
export interface CommitmentDTO {
  amountCents: number
  currency: string
  period: 'one_time' | 'monthly' | 'semester' | 'annual'
  periodLabel: string
  formatted: string
  formattedWithPeriod: string
}

/**
 * Sponsorship statistics
 */
export interface SponsorshipStatisticsDTO {
  total: number
  active: number
  pending: number
  revoked: number
  declined: number
  totalCommitmentCents: number
  totalCommitmentFormatted: string

  // By relationship breakdown
  byRelationship: Record<SponsorRelationshipType, number>

  // By status breakdown
  byStatus: Record<SponsorshipStatusType, number>

  // Fraud stats
  flaggedCount: number
}

/**
 * Paginated sponsorships result
 */
export interface PaginatedSponsorshipsDTO {
  sponsorships: SponsorshipSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Sponsor profile for students
 */
export interface SponsorProfileDTO {
  id: string
  name: string
  email: string
  relationship: SponsorRelationshipType
  relationshipLabel: string
  sponsorshipStatus: SponsorshipStatusType
  commitment: CommitmentDTO | null
  sponsorshipCreatedAt: string
}

/**
 * Student profile for sponsors
 */
export interface SponsoredStudentDTO {
  id: string
  name: string
  email: string
  relationship: SponsorRelationshipType
  relationshipLabel: string
  sponsorshipId: string
  sponsorshipStatus: SponsorshipStatusType
  commitment: CommitmentDTO | null
  pendingAttestations: number
  sponsorshipCreatedAt: string
}

// Helper functions to derive DTO values

export function getStatusLabel(status: SponsorshipStatusType): string {
  const labels: Record<SponsorshipStatusType, string> = {
    pending: 'Pending',
    accepted: 'Active',
    declined: 'Declined',
    revoked: 'Terminated',
    expired: 'Expired',
  }
  return labels[status] || status
}

export function getStatusColor(
  status: SponsorshipStatusType
): 'green' | 'gray' | 'yellow' | 'red' | 'blue' {
  const colors: Record<SponsorshipStatusType, 'green' | 'gray' | 'yellow' | 'red' | 'blue'> = {
    pending: 'yellow',
    accepted: 'green',
    declined: 'gray',
    revoked: 'red',
    expired: 'gray',
  }
  return colors[status] || 'gray'
}

export function getRelationshipLabel(relationship: SponsorRelationshipType): string {
  const labels: Record<SponsorRelationshipType, string> = {
    parent: 'Parent',
    grandparent: 'Grandparent',
    sibling: 'Sibling',
    uncle_aunt: 'Uncle/Aunt',
    cousin: 'Cousin',
    spouse: 'Spouse',
    employer: 'Employer',
    scholarship: 'Scholarship',
    government: 'Government',
    organization: 'Organization',
    friend: 'Family Friend',
    self: 'Self',
    other: 'Other',
  }
  return labels[relationship] || relationship
}

export function getPeriodLabel(period: 'one_time' | 'monthly' | 'semester' | 'annual'): string {
  const labels: Record<string, string> = {
    one_time: 'One-time',
    monthly: 'Monthly',
    semester: 'Per Semester',
    annual: 'Annually',
  }
  return labels[period] || period
}

export function formatCurrency(amountCents: number, currency: string): string {
  const amount = amountCents / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount)
}
