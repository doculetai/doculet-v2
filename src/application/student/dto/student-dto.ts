/**
 * Student DTOs
 *
 * Data Transfer Objects for student-related API responses.
 * These DTOs provide comprehensive data structures for the student dashboard UI.
 */

import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'

// =============================================================================
// Core Student DTOs
// =============================================================================

/**
 * Full student details DTO
 * Used for detailed student profile views
 */
export interface StudentDTO {
  id: string
  userId: string
  email: string
  phone: string | null

  // Profile
  profile: StudentProfileDTO

  // Status
  status: ProfileStatusType
  statusLabel: string
  statusColor: StatusColor

  // Academic
  academic: AcademicInfoDTO

  // Verification
  verification: VerificationSummaryDTO

  // Financial
  financial: FinancialSummaryDTO

  // Sponsorship
  sponsorship: SponsorshipOverviewSummaryDTO

  // Metadata
  isActive: boolean
  isVerified: boolean
  onboardingComplete: boolean
  createdAt: string
  updatedAt: string
}

/**
 * Summary for list views
 */
export interface StudentSummaryDTO {
  id: string
  userId: string
  email: string
  fullName: string
  avatar: string | null

  // Status
  status: ProfileStatusType
  statusLabel: string
  statusColor: StatusColor

  // Key metrics
  verificationProgress: number // 0-100
  verificationTier: VerificationTierDTO | null
  documentCount: number
  sponsorCount: number
  totalFundingCents: number
  totalFundingFormatted: string
  currency: string

  // Flags
  isActive: boolean
  isVerified: boolean
  hasPendingActions: boolean

  // Timestamps
  lastActiveAt: string | null
  createdAt: string
}

/**
 * Comprehensive dashboard data for students
 */
export interface StudentDashboardDTO {
  // Student info
  student: StudentSummaryDTO

  // Verification status
  verification: VerificationProgressDTO

  // Documents overview
  documents: DocumentsOverviewDTO

  // Sponsorships
  sponsorships: SponsorshipsOverviewDTO

  // Financial profile
  financial: FinancialProfileDTO

  // Applications
  applications: ApplicationsOverviewDTO

  // Action items (things needing attention)
  actionItems: ActionItemDTO[]

  // Activity timeline
  recentActivity: ActivityItemDTO[]

  // Quick stats
  stats: DashboardStatsDTO
}

// =============================================================================
// Profile DTOs
// =============================================================================

/**
 * Student profile information
 */
export interface StudentProfileDTO {
  firstName: string | null
  lastName: string | null
  fullName: string
  dateOfBirth: string | null
  age: number | null
  nationality: string | null
  address: AddressDTO | null
  avatar: string | null
  timezone: string | null
  language: string | null
}

/**
 * Address structure
 */
export interface AddressDTO {
  street: string | null
  city: string | null
  state: string | null
  postalCode: string | null
  country: string | null
  formatted: string | null
}

/**
 * Academic information
 */
export interface AcademicInfoDTO {
  universityTarget: string | null
  programOfStudy: string | null
  intendedEnrollmentYear: number | null
  intendedEnrollmentTerm: string | null
  educationLevel: string | null
  currentInstitution: string | null
  gpa: number | null
}

// =============================================================================
// Verification DTOs
// =============================================================================

/**
 * Comprehensive verification progress
 */
export interface VerificationProgressDTO {
  // Overall progress
  overallProgress: number // 0-100
  currentTier: VerificationTierDTO | null
  nextTier: VerificationTierDTO | null
  maxTier: VerificationTierDTO

  // Individual steps
  steps: VerificationStepDTO[]
  completedSteps: number
  totalSteps: number

  // Identity verification
  identity: IdentityVerificationDTO

  // Document verification
  documents: DocumentVerificationSummaryDTO

  // Bank verification
  bankAccounts: BankVerificationSummaryDTO

  // Sponsorship attestations
  attestations: AttestationVerificationSummaryDTO

  // Trust score
  trustScore: TrustScoreDTO | null

  // Timestamps
  lastVerifiedAt: string | null
  nextExpirationAt: string | null
}

/**
 * Verification tier information
 */
export interface VerificationTierDTO {
  tier: 'ai_only' | 'bank_confirmed' | 'full'
  label: string
  description: string
  color: StatusColor
  icon: string
  level: number // 1, 2, or 3
  requirements: string[]
  benefits: string[]
}

/**
 * Individual verification step
 */
export interface VerificationStepDTO {
  id: string
  name: string
  description: string
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped'
  statusLabel: string
  statusColor: StatusColor
  isRequired: boolean
  isComplete: boolean
  completedAt: string | null
  expiresAt: string | null
  order: number
  category: 'identity' | 'document' | 'bank' | 'sponsorship'
  actionUrl: string | null
  actionLabel: string | null
}

/**
 * Identity verification status
 */
export interface IdentityVerificationDTO {
  status: 'pending' | 'in_progress' | 'verified' | 'failed' | 'expired'
  statusLabel: string
  statusColor: StatusColor

  // Methods
  bvnVerified: boolean
  bvnMasked: string | null
  ninVerified: boolean
  ninMasked: string | null
  faceVerified: boolean

  // Score
  overallScore: number | null
  confidenceLevel: 'high' | 'medium' | 'low' | null

  // Verified data
  verifiedName: string | null
  nameMatchScore: number | null

  // Timestamps
  verifiedAt: string | null
  expiresAt: string | null

  // Retry info
  canRetry: boolean
  attemptCount: number
  maxAttempts: number
}

/**
 * Document verification summary
 */
export interface DocumentVerificationSummaryDTO {
  totalDocuments: number
  verifiedDocuments: number
  pendingDocuments: number
  rejectedDocuments: number
  progress: number // 0-100
  requiredTypes: DocumentTypeRequirementDTO[]
}

/**
 * Document type requirement
 */
export interface DocumentTypeRequirementDTO {
  type: string
  label: string
  isRequired: boolean
  isSubmitted: boolean
  isVerified: boolean
  documentId: string | null
  status: 'not_submitted' | 'pending' | 'verified' | 'rejected'
  statusLabel: string
  statusColor: StatusColor
}

/**
 * Bank verification summary
 */
export interface BankVerificationSummaryDTO {
  totalAccounts: number
  verifiedAccounts: number
  linkedAccounts: number
  hasVerifiedAccount: boolean
  primaryAccountId: string | null
  totalBalanceCents: number
  totalBalanceFormatted: string
  currency: string
  lastSyncedAt: string | null
}

/**
 * Attestation verification summary
 */
export interface AttestationVerificationSummaryDTO {
  totalAttestations: number
  verifiedAttestations: number
  pendingAttestations: number
  hasVerifiedAttestation: boolean
  totalAttestedAmountCents: number
  totalAttestedAmountFormatted: string
  currency: string
}

/**
 * Trust score information
 */
export interface TrustScoreDTO {
  score: number // 0-100
  level: 'excellent' | 'good' | 'fair' | 'poor'
  levelLabel: string
  levelColor: StatusColor
  breakdown: TrustScoreBreakdownDTO
  lastCalculatedAt: string
}

/**
 * Trust score breakdown
 */
export interface TrustScoreBreakdownDTO {
  identityScore: number
  documentScore: number
  bankScore: number
  sponsorshipScore: number
  historyScore: number
}

/**
 * Verification summary (compact)
 */
export interface VerificationSummaryDTO {
  tier: VerificationTierDTO | null
  progress: number
  isVerified: boolean
  trustScore: number | null
  lastVerifiedAt: string | null
}

// =============================================================================
// Financial DTOs
// =============================================================================

/**
 * Comprehensive financial profile
 */
export interface FinancialProfileDTO {
  // Summary
  summary: FinancialSummaryDTO

  // Bank accounts
  bankAccounts: BankAccountDTO[]

  // Funding sources breakdown
  fundingSources: FundingSourceDTO[]

  // Target funding
  targetFunding: TargetFundingDTO | null

  // Monthly breakdown (for charts)
  monthlyBreakdown: MonthlyFundingDTO[]

  // Currency
  primaryCurrency: string
}

/**
 * Financial summary
 */
export interface FinancialSummaryDTO {
  totalFundsCents: number
  totalFundsFormatted: string
  verifiedFundsCents: number
  verifiedFundsFormatted: string
  unverifiedFundsCents: number
  unverifiedFundsFormatted: string
  currency: string
  fundingSufficiency: FundingSufficiencyDTO | null
  lastUpdatedAt: string | null
}

/**
 * Bank account information
 */
export interface BankAccountDTO {
  id: string
  bankName: string
  bankCode: string
  accountNumberMasked: string
  accountName: string
  isVerified: boolean
  isPrimary: boolean
  balanceCents: number
  balanceFormatted: string
  currency: string
  lastSyncedAt: string | null
  status: 'active' | 'pending' | 'disconnected' | 'error'
  statusLabel: string
  statusColor: StatusColor
}

/**
 * Funding source breakdown
 */
export interface FundingSourceDTO {
  source: 'personal_savings' | 'sponsor' | 'scholarship' | 'loan' | 'other'
  sourceLabel: string
  amountCents: number
  amountFormatted: string
  percentage: number
  isVerified: boolean
  details: string | null
}

/**
 * Target funding information
 */
export interface TargetFundingDTO {
  targetAmountCents: number
  targetAmountFormatted: string
  currentAmountCents: number
  currentAmountFormatted: string
  progressPercentage: number
  shortfallCents: number
  shortfallFormatted: string
  isSufficient: boolean
  currency: string
  targetUniversity: string | null
  programDuration: number | null // in years
  estimatedCosts: EstimatedCostDTO[]
}

/**
 * Estimated cost item
 */
export interface EstimatedCostDTO {
  category: 'tuition' | 'living' | 'books' | 'travel' | 'insurance' | 'visa' | 'other'
  categoryLabel: string
  amountCents: number
  amountFormatted: string
  period: 'one_time' | 'monthly' | 'semester' | 'annual'
  periodLabel: string
  notes: string | null
}

/**
 * Funding sufficiency assessment
 */
export interface FundingSufficiencyDTO {
  isSufficient: boolean
  coveragePercentage: number
  shortfallCents: number
  shortfallFormatted: string
  assessment: 'excellent' | 'good' | 'moderate' | 'insufficient' | 'unknown'
  assessmentLabel: string
  assessmentColor: StatusColor
  recommendations: string[]
}

/**
 * Monthly funding data (for charts)
 */
export interface MonthlyFundingDTO {
  month: string // YYYY-MM
  monthLabel: string // "January 2024"
  totalCents: number
  totalFormatted: string
  bySponsor: Record<string, number>
  bySource: Record<string, number>
}

// =============================================================================
// Sponsorship DTOs
// =============================================================================

/**
 * Sponsorship overview summary for StudentDTO
 */
export interface SponsorshipOverviewSummaryDTO {
  totalSponsors: number
  activeSponsors: number
  pendingInvitations: number
  totalCommitmentCents: number
  totalCommitmentFormatted: string
}

/**
 * Sponsorship overview for dashboard
 */
export interface SponsorshipsOverviewDTO {
  totalSponsors: number
  activeSponsors: number
  pendingInvitations: number
  totalCommitmentCents: number
  totalCommitmentFormatted: string
  monthlyCommitmentCents: number
  monthlyCommitmentFormatted: string
  currency: string
  sponsors: SponsorSummaryDTO[]
  recentActivity: SponsorshipActivityDTO[]
}

/**
 * Sponsor summary for student view
 */
export interface SponsorSummaryDTO {
  id: string
  sponsorId: string
  name: string
  email: string
  avatar: string | null
  relationship: string
  relationshipLabel: string
  status: string
  statusLabel: string
  statusColor: StatusColor
  commitmentCents: number | null
  commitmentFormatted: string | null
  commitmentPeriod: string | null
  commitmentPeriodLabel: string | null
  isKycVerified: boolean
  hasActiveAttestation: boolean
  lastAttestationAt: string | null
  sponsorshipCreatedAt: string
}

/**
 * Sponsorship activity item
 */
export interface SponsorshipActivityDTO {
  id: string
  type: 'invitation_sent' | 'invitation_accepted' | 'attestation_submitted' | 'attestation_verified' | 'commitment_updated'
  description: string
  sponsorName: string
  timestamp: string
  relativeTime: string
}

// =============================================================================
// Document DTOs
// =============================================================================

/**
 * Documents overview for dashboard
 */
export interface DocumentsOverviewDTO {
  totalDocuments: number
  verifiedDocuments: number
  pendingDocuments: number
  expiringDocuments: number
  recentDocuments: DocumentSummaryDTO[]
  byType: DocumentsByTypeDTO[]
  storageUsed: StorageUsageDTO
}

/**
 * Document summary
 */
export interface DocumentSummaryDTO {
  id: string
  name: string
  type: string
  typeLabel: string
  status: string
  statusLabel: string
  statusColor: StatusColor
  uploadedAt: string
  verifiedAt: string | null
  expiresAt: string | null
  isExpiringSoon: boolean
  thumbnailUrl: string | null
  fileSizeBytes: number
  fileSizeFormatted: string
}

/**
 * Documents grouped by type
 */
export interface DocumentsByTypeDTO {
  type: string
  typeLabel: string
  count: number
  verifiedCount: number
  isRequired: boolean
  latestDocument: DocumentSummaryDTO | null
}

/**
 * Storage usage information
 */
export interface StorageUsageDTO {
  usedBytes: number
  usedFormatted: string
  limitBytes: number
  limitFormatted: string
  percentageUsed: number
}

// =============================================================================
// Application DTOs
// =============================================================================

/**
 * Applications overview for dashboard
 */
export interface ApplicationsOverviewDTO {
  totalApplications: number
  activeApplications: number
  submittedApplications: number
  acceptedApplications: number
  rejectedApplications: number
  applications: ApplicationSummaryDTO[]
}

/**
 * Application summary
 */
export interface ApplicationSummaryDTO {
  id: string
  universityName: string
  universityLogo: string | null
  programName: string
  programType: string
  intake: string // e.g., "Fall 2025"
  status: ApplicationStatusType
  statusLabel: string
  statusColor: StatusColor
  progress: number // 0-100
  deadline: string | null
  isDeadlineSoon: boolean
  daysUntilDeadline: number | null
  submittedAt: string | null
  lastUpdatedAt: string
  requiredDocuments: number
  submittedDocuments: number
  missingDocuments: string[]
}

/**
 * Application status types
 */
export type ApplicationStatusType =
  | 'draft'
  | 'in_progress'
  | 'ready_to_submit'
  | 'submitted'
  | 'under_review'
  | 'additional_info_required'
  | 'accepted'
  | 'conditionally_accepted'
  | 'rejected'
  | 'withdrawn'

/**
 * Application history for a student
 */
export interface ApplicationHistoryDTO {
  applications: ApplicationDetailDTO[]
  summary: ApplicationHistorySummaryDTO
}

/**
 * Detailed application information
 */
export interface ApplicationDetailDTO extends ApplicationSummaryDTO {
  notes: string | null
  timeline: ApplicationTimelineItemDTO[]
  documents: ApplicationDocumentDTO[]
  requirements: ApplicationRequirementDTO[]
}

/**
 * Application timeline item
 */
export interface ApplicationTimelineItemDTO {
  id: string
  event: string
  description: string
  timestamp: string
  relativeTime: string
  actor: string | null
}

/**
 * Application document
 */
export interface ApplicationDocumentDTO {
  documentId: string
  documentName: string
  documentType: string
  isRequired: boolean
  isSubmitted: boolean
  isVerified: boolean
  status: string
  statusLabel: string
}

/**
 * Application requirement
 */
export interface ApplicationRequirementDTO {
  id: string
  name: string
  description: string
  category: string
  isMet: boolean
  status: 'met' | 'not_met' | 'pending' | 'waived'
  statusLabel: string
}

/**
 * Application history summary
 */
export interface ApplicationHistorySummaryDTO {
  totalApplications: number
  acceptanceRate: number
  averageProcessingDays: number
  mostRecentApplication: string | null
}

// =============================================================================
// Action Items & Activity
// =============================================================================

/**
 * Action item requiring student attention
 */
export interface ActionItemDTO {
  id: string
  type: ActionItemType
  priority: 'high' | 'medium' | 'low'
  priorityLabel: string
  priorityColor: StatusColor
  title: string
  description: string
  actionUrl: string
  actionLabel: string
  category: 'verification' | 'document' | 'sponsorship' | 'application' | 'account'
  categoryLabel: string
  dueDate: string | null
  isOverdue: boolean
  createdAt: string
  relatedEntityId: string | null
  relatedEntityType: string | null
}

/**
 * Action item types
 */
export type ActionItemType =
  | 'complete_verification'
  | 'upload_document'
  | 'reupload_document'
  | 'link_bank_account'
  | 'respond_to_sponsor'
  | 'complete_attestation'
  | 'update_profile'
  | 'submit_application'
  | 'provide_additional_info'
  | 'renew_document'
  | 'verify_email'
  | 'verify_phone'

/**
 * Activity timeline item
 */
export interface ActivityItemDTO {
  id: string
  type: string
  title: string
  description: string
  timestamp: string
  relativeTime: string
  icon: string
  iconColor: StatusColor
  entityId: string | null
  entityType: string | null
  entityUrl: string | null
  actor: ActivityActorDTO | null
}

/**
 * Activity actor
 */
export interface ActivityActorDTO {
  id: string
  name: string
  type: 'student' | 'sponsor' | 'university' | 'system'
  avatar: string | null
}

// =============================================================================
// Dashboard Stats
// =============================================================================

/**
 * Quick dashboard stats
 */
export interface DashboardStatsDTO {
  verificationProgress: number
  documentCount: number
  verifiedDocumentCount: number
  sponsorCount: number
  activeSponsorCount: number
  totalFundingCents: number
  totalFundingFormatted: string
  verifiedFundingCents: number
  verifiedFundingFormatted: string
  applicationCount: number
  pendingActionCount: number
  trustScore: number | null
  lastActivityAt: string | null
}

// =============================================================================
// Admin Statistics DTOs
// =============================================================================

/**
 * Student statistics for admin dashboard
 */
export interface StudentStatisticsDTO {
  // Totals
  total: number
  activeToday: number
  newThisWeek: number
  newThisMonth: number

  // By status
  byStatus: {
    pending: number
    onboarding: number
    active: number
    suspended: number
    deactivated: number
  }

  // By verification tier
  byVerificationTier: {
    unverified: number
    aiOnly: number
    bankConfirmed: number
    full: number
  }

  // Verification metrics
  verificationMetrics: {
    averageProgress: number
    identityVerifiedRate: number
    bankLinkedRate: number
    fullVerifiedRate: number
    averageTrustScore: number
  }

  // Financial metrics
  financialMetrics: {
    totalVerifiedFundsCents: number
    totalVerifiedFundsFormatted: string
    averageFundingCents: number
    averageFundingFormatted: string
    sufficientFundingRate: number
  }

  // Sponsorship metrics
  sponsorshipMetrics: {
    studentsWithSponsors: number
    averageSponsorsPerStudent: number
    totalActiveSponsorships: number
    averageCommitmentCents: number
    averageCommitmentFormatted: string
  }

  // Application metrics
  applicationMetrics: {
    studentsWithApplications: number
    totalApplications: number
    averageApplicationsPerStudent: number
    acceptanceRate: number
  }

  // Trends
  trends: StudentTrendDTO[]

  // Top universities targeted
  topUniversities: TopUniversityDTO[]

  // Currency
  currency: string
}

/**
 * Student trend data point
 */
export interface StudentTrendDTO {
  date: string
  dateLabel: string
  newStudents: number
  activeStudents: number
  verifiedStudents: number
}

/**
 * Top university data
 */
export interface TopUniversityDTO {
  name: string
  studentCount: number
  percentage: number
}

// =============================================================================
// Pagination DTOs
// =============================================================================

/**
 * Paginated students result
 */
export interface PaginatedStudentsDTO {
  students: StudentSummaryDTO[]
  total: number
  page: number
  limit: number
  totalPages: number
  hasMore: boolean
}

// =============================================================================
// Common Types
// =============================================================================

/**
 * Status color type
 */
export type StatusColor = 'green' | 'yellow' | 'red' | 'blue' | 'gray' | 'orange' | 'purple'

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Get status label for profile status
 */
export function getStatusLabel(status: ProfileStatusType): string {
  const labels: Record<ProfileStatusType, string> = {
    pending: 'Pending',
    onboarding: 'Onboarding',
    active: 'Active',
    suspended: 'Suspended',
    deactivated: 'Deactivated',
    deleted: 'Deleted',
  }
  return labels[status] || status
}

/**
 * Get status color for profile status
 */
export function getStatusColor(status: ProfileStatusType): StatusColor {
  const colors: Record<ProfileStatusType, StatusColor> = {
    pending: 'yellow',
    onboarding: 'blue',
    active: 'green',
    suspended: 'red',
    deactivated: 'gray',
    deleted: 'gray',
  }
  return colors[status] || 'gray'
}

/**
 * Get verification tier info
 */
export function getVerificationTierInfo(tier: 'ai_only' | 'bank_confirmed' | 'full'): VerificationTierDTO {
  const tiers: Record<string, VerificationTierDTO> = {
    ai_only: {
      tier: 'ai_only',
      label: 'AI Verified',
      description: 'Documents verified by AI analysis',
      color: 'blue',
      icon: 'robot',
      level: 1,
      requirements: ['Upload required documents', 'Pass AI verification'],
      benefits: ['Basic verification badge', 'Document sharing'],
    },
    bank_confirmed: {
      tier: 'bank_confirmed',
      label: 'Bank Confirmed',
      description: 'Financial data confirmed via bank connection',
      color: 'yellow',
      icon: 'bank',
      level: 2,
      requirements: ['AI verification complete', 'Link bank account', 'Verify bank statements'],
      benefits: ['Enhanced verification badge', 'Real-time balance verification', 'Faster application processing'],
    },
    full: {
      tier: 'full',
      label: 'Fully Verified',
      description: 'Complete verification with sponsor attestation',
      color: 'green',
      icon: 'shield-check',
      level: 3,
      requirements: ['Bank confirmation complete', 'Sponsor attestation', 'Identity verification'],
      benefits: ['Premium verification badge', 'Priority application review', 'Enhanced trust score', 'Scholarship eligibility'],
    },
  }
  const tierInfo = tiers[tier]
  if (!tierInfo) {
    throw new Error(`Unknown verification tier: ${tier}`)
  }
  return tierInfo
}

/**
 * Get action item priority color
 */
export function getActionItemPriorityColor(priority: 'high' | 'medium' | 'low'): StatusColor {
  const colors: Record<string, StatusColor> = {
    high: 'red',
    medium: 'yellow',
    low: 'blue',
  }
  return colors[priority] || 'gray'
}

/**
 * Format file size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

/**
 * Format currency
 */
export function formatCurrency(amountCents: number, currency: string): string {
  const amount = amountCents / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount)
}

/**
 * Get relative time string
 */
export function getRelativeTime(date: Date | string): string {
  const now = new Date()
  const then = typeof date === 'string' ? new Date(date) : date
  const diffMs = now.getTime() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return then.toLocaleDateString()
}
