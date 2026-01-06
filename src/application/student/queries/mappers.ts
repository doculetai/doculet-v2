/**
 * Student Query Mappers
 *
 * Convert domain entities and aggregated data to DTOs for query responses.
 * These mappers transform internal domain models into API-ready data structures.
 */

import type { User } from '@/domain/user/aggregates/user'
import type { Document } from '@/domain/document/aggregates/document'
import type { IdentityVerification } from '@/domain/identity/aggregates/identity-verification'
import type {
  StudentDTO,
  StudentSummaryDTO,
  StudentDashboardDTO,
  StudentProfileDTO,
  AddressDTO,
  AcademicInfoDTO,
  VerificationProgressDTO,
  VerificationStepDTO,
  IdentityVerificationDTO,
  DocumentVerificationSummaryDTO,
  DocumentTypeRequirementDTO,
  BankVerificationSummaryDTO,
  AttestationVerificationSummaryDTO,
  TrustScoreDTO,
  VerificationSummaryDTO,
  FinancialProfileDTO,
  FinancialSummaryDTO,
  BankAccountDTO,
  FundingSourceDTO,
  SponsorshipsOverviewDTO,
  SponsorSummaryDTO,
  DocumentsOverviewDTO,
  DocumentSummaryDTO,
  DocumentsByTypeDTO,
  StorageUsageDTO,
  ApplicationsOverviewDTO,
  ActionItemDTO,
  ActivityItemDTO,
  DashboardStatsDTO,
  StatusColor,
} from '../dto'
import {
  getStatusLabel,
  getStatusColor,
  getVerificationTierInfo,
  formatCurrency,
  formatFileSize,
} from '../dto'

// =============================================================================
// Core Student Mappers
// =============================================================================

/**
 * Map User aggregate to full StudentDTO
 */
export function toStudentDTO(
  user: User,
  additionalData: {
    documents?: Document[]
    identityVerification?: IdentityVerification | null
    sponsorships?: Array<{
      id: string
      sponsorId: string
      sponsorName: string
      sponsorEmail: string
      relationship: string
      status: string
      commitmentCents: number | null
      commitmentPeriod: string | null
      isKycVerified: boolean
    }>
    bankAccounts?: Array<{
      id: string
      bankName: string
      balanceCents: number
      isVerified: boolean
    }>
    trustScore?: number | null
  } = {}
): StudentDTO {
  const profile = toStudentProfileDTO(user)
  const academic = toAcademicInfoDTO(user)
  const verification = toVerificationSummaryDTO(user, additionalData)
  const financial = toFinancialSummaryDTO(additionalData)
  const sponsorship = toSponsorshipSummaryDTO(additionalData)

  return {
    id: user.id.value,
    userId: user.id.value,
    email: user.email.value,
    phone: user.phone?.value ?? null,
    profile,
    status: user.status.value,
    statusLabel: getStatusLabel(user.status.value),
    statusColor: getStatusColor(user.status.value),
    academic,
    verification,
    financial,
    sponsorship: {
      totalSponsors: sponsorship.totalSponsors,
      activeSponsors: sponsorship.activeSponsors,
      pendingInvitations: sponsorship.pendingInvitations,
      totalCommitmentCents: sponsorship.totalCommitmentCents,
      totalCommitmentFormatted: sponsorship.totalCommitmentFormatted,
    },
    isActive: user.isActive,
    isVerified: verification.isVerified,
    onboardingComplete: user.isOnboardingComplete,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

/**
 * Map User aggregate to StudentSummaryDTO
 */
export function toStudentSummaryDTO(
  user: User,
  metrics: {
    verificationProgress?: number
    verificationTier?: 'ai_only' | 'bank_confirmed' | 'full' | null
    documentCount?: number
    sponsorCount?: number
    totalFundingCents?: number
    hasPendingActions?: boolean
    lastActiveAt?: Date | null
  } = {}
): StudentSummaryDTO {
  const verificationTier = metrics.verificationTier
    ? getVerificationTierInfo(metrics.verificationTier)
    : null

  const totalFunding = metrics.totalFundingCents ?? 0

  return {
    id: user.id.value,
    userId: user.id.value,
    email: user.email.value,
    fullName: user.fullName,
    avatar: user.profile.avatar ?? null,
    status: user.status.value,
    statusLabel: getStatusLabel(user.status.value),
    statusColor: getStatusColor(user.status.value),
    verificationProgress: metrics.verificationProgress ?? 0,
    verificationTier,
    documentCount: metrics.documentCount ?? 0,
    sponsorCount: metrics.sponsorCount ?? 0,
    totalFundingCents: totalFunding,
    totalFundingFormatted: formatCurrency(totalFunding, 'NGN'),
    currency: 'NGN',
    isActive: user.isActive,
    isVerified: (metrics.verificationProgress ?? 0) >= 100,
    hasPendingActions: metrics.hasPendingActions ?? false,
    lastActiveAt: metrics.lastActiveAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  }
}

/**
 * Map to comprehensive StudentDashboardDTO
 */
export function toStudentDashboardDTO(
  user: User,
  dashboardData: {
    documents: Document[]
    identityVerification: IdentityVerification | null
    sponsorships: Array<{
      id: string
      sponsorId: string
      sponsorName: string
      sponsorEmail: string
      sponsorAvatar?: string | null
      relationship: string
      status: string
      commitmentCents: number | null
      commitmentPeriod: string | null
      isKycVerified: boolean
      hasActiveAttestation: boolean
      lastAttestationAt?: Date | null
      createdAt: Date
    }>
    pendingInvitations: number
    bankAccounts: Array<{
      id: string
      bankName: string
      bankCode: string
      accountNumberMasked: string
      accountName: string
      balanceCents: number
      currency: string
      isVerified: boolean
      isPrimary: boolean
      lastSyncedAt: Date | null
      status: 'active' | 'pending' | 'disconnected' | 'error'
    }>
    attestations: Array<{
      id: string
      isVerified: boolean
      amountCents: number
    }>
    applications: Array<{
      id: string
      universityName: string
      programName: string
      status: string
      deadline: Date | null
      submittedAt: Date | null
    }>
    actionItems: ActionItemDTO[]
    recentActivity: ActivityItemDTO[]
    trustScore: number | null
  }
): StudentDashboardDTO {
  const studentSummary = toStudentSummaryDTO(user, {
    verificationProgress: calculateVerificationProgress(user, dashboardData),
    verificationTier: determineVerificationTier(user, dashboardData),
    documentCount: dashboardData.documents.length,
    sponsorCount: dashboardData.sponsorships.filter((s) => s.status === 'accepted').length,
    totalFundingCents: calculateTotalFunding(dashboardData),
    hasPendingActions: dashboardData.actionItems.length > 0,
    lastActiveAt: user.lastLoginAt ?? null,
  })

  const verification = toVerificationProgressDTO(user, dashboardData)
  const documents = toDocumentsOverviewDTO(dashboardData.documents)
  const sponsorships = toSponsorshipsOverviewDTO(dashboardData)
  const financial = toFinancialProfileDTO(dashboardData)
  const applications = toApplicationsOverviewDTO(dashboardData.applications)
  const stats = toDashboardStatsDTO(user, dashboardData)

  return {
    student: studentSummary,
    verification,
    documents,
    sponsorships,
    financial,
    applications,
    actionItems: dashboardData.actionItems,
    recentActivity: dashboardData.recentActivity,
    stats,
  }
}

// =============================================================================
// Profile Mappers
// =============================================================================

/**
 * Map to StudentProfileDTO
 */
export function toStudentProfileDTO(user: User): StudentProfileDTO {
  const profile = user.profile
  const address = profile.address ? toAddressDTO(profile.address) : null

  // Calculate age if date of birth is available
  let age: number | null = null
  if (profile.dateOfBirth) {
    const today = new Date()
    const birthDate = profile.dateOfBirth
    age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
  }

  return {
    firstName: profile.firstName ?? null,
    lastName: profile.lastName ?? null,
    fullName: user.fullName,
    dateOfBirth: profile.dateOfBirth?.toISOString() ?? null,
    age,
    nationality: profile.nationality ?? null,
    address,
    avatar: profile.avatar ?? null,
    timezone: profile.timezone ?? null,
    language: profile.language ?? null,
  }
}

/**
 * Map to AddressDTO
 */
export function toAddressDTO(address: {
  street?: string
  city?: string
  state?: string
  postalCode?: string
  country?: string
}): AddressDTO {
  const parts = [address.street, address.city, address.state, address.postalCode, address.country]
    .filter(Boolean)

  return {
    street: address.street ?? null,
    city: address.city ?? null,
    state: address.state ?? null,
    postalCode: address.postalCode ?? null,
    country: address.country ?? null,
    formatted: parts.length > 0 ? parts.join(', ') : null,
  }
}

/**
 * Map to AcademicInfoDTO
 */
export function toAcademicInfoDTO(user: User): AcademicInfoDTO {
  const studentData = user.studentData

  return {
    universityTarget: studentData?.universityTarget ?? null,
    programOfStudy: studentData?.programOfStudy ?? null,
    intendedEnrollmentYear: studentData?.intendedEnrollmentYear ?? null,
    intendedEnrollmentTerm: null, // Would need to be added to domain
    educationLevel: null,
    currentInstitution: null,
    gpa: null,
  }
}

// =============================================================================
// Verification Mappers
// =============================================================================

/**
 * Map to comprehensive VerificationProgressDTO
 */
export function toVerificationProgressDTO(
  user: User,
  data: {
    identityVerification: IdentityVerification | null
    documents: Document[]
    bankAccounts: Array<{ isVerified: boolean; balanceCents: number }>
    attestations: Array<{ isVerified: boolean; amountCents: number }>
    trustScore: number | null
  }
): VerificationProgressDTO {
  const steps = buildVerificationSteps(user, data)
  const completedSteps = steps.filter((s) => s.isComplete).length
  const totalSteps = steps.length
  const overallProgress = Math.round((completedSteps / totalSteps) * 100)

  const currentTier = determineVerificationTier(user, data)
  const currentTierDTO = currentTier ? getVerificationTierInfo(currentTier) : null
  const nextTier = getNextTier(currentTier)
  const nextTierDTO = nextTier ? getVerificationTierInfo(nextTier) : null

  const identity = toIdentityVerificationDTO(data.identityVerification)
  const documents = toDocumentVerificationSummaryDTO(data.documents)
  const bankAccounts = toBankVerificationSummaryDTO(data.bankAccounts)
  const attestations = toAttestationVerificationSummaryDTO(data.attestations)
  const trustScore = data.trustScore ? toTrustScoreDTO(data.trustScore) : null

  return {
    overallProgress,
    currentTier: currentTierDTO,
    nextTier: nextTierDTO,
    maxTier: getVerificationTierInfo('full'),
    steps,
    completedSteps,
    totalSteps,
    identity,
    documents,
    bankAccounts,
    attestations,
    trustScore,
    lastVerifiedAt: getLastVerifiedAt(data),
    nextExpirationAt: getNextExpirationAt(data.documents),
  }
}

/**
 * Build verification steps
 */
function buildVerificationSteps(
  user: User,
  data: {
    identityVerification: IdentityVerification | null
    documents: Document[]
    bankAccounts: Array<{ isVerified: boolean }>
    attestations: Array<{ isVerified: boolean }>
  }
): VerificationStepDTO[] {
  const steps: VerificationStepDTO[] = []
  let order = 1

  // Email verification step
  steps.push({
    id: 'email_verification',
    name: 'Email Verification',
    description: 'Verify your email address',
    status: user.onboarding.emailVerified ? 'completed' : 'pending',
    statusLabel: user.onboarding.emailVerified ? 'Verified' : 'Pending',
    statusColor: user.onboarding.emailVerified ? 'green' : 'yellow',
    isRequired: true,
    isComplete: user.onboarding.emailVerified,
    completedAt: null,
    expiresAt: null,
    order: order++,
    category: 'identity',
    actionUrl: user.onboarding.emailVerified ? null : '/verify-email',
    actionLabel: user.onboarding.emailVerified ? null : 'Verify Email',
  })

  // Profile completion step
  steps.push({
    id: 'profile_completion',
    name: 'Profile Completion',
    description: 'Complete your personal information',
    status: user.onboarding.profileCompleted ? 'completed' : 'pending',
    statusLabel: user.onboarding.profileCompleted ? 'Complete' : 'Incomplete',
    statusColor: user.onboarding.profileCompleted ? 'green' : 'yellow',
    isRequired: true,
    isComplete: user.onboarding.profileCompleted,
    completedAt: null,
    expiresAt: null,
    order: order++,
    category: 'identity',
    actionUrl: user.onboarding.profileCompleted ? null : '/profile',
    actionLabel: user.onboarding.profileCompleted ? null : 'Complete Profile',
  })

  // Identity verification step
  const identityComplete = data.identityVerification?.isComplete ?? false
  const identityStatus = getIdentityStepStatus(data.identityVerification)
  steps.push({
    id: 'identity_verification',
    name: 'Identity Verification',
    description: 'Verify your identity with BVN or NIN',
    status: identityStatus,
    statusLabel: getStepStatusLabel(identityStatus),
    statusColor: getStepStatusColor(identityStatus),
    isRequired: true,
    isComplete: identityComplete,
    completedAt: data.identityVerification?.completedAt?.toISOString() ?? null,
    expiresAt: null,
    order: order++,
    category: 'identity',
    actionUrl: identityComplete ? null : '/verify-identity',
    actionLabel: identityComplete ? null : 'Verify Identity',
  })

  // Document upload step
  const hasRequiredDocs = data.documents.length >= 1 // Simplified check
  const verifiedDocs = data.documents.filter((d) => d.status.isVerified()).length
  const documentsComplete = verifiedDocs > 0
  steps.push({
    id: 'document_upload',
    name: 'Document Upload',
    description: 'Upload required financial documents',
    status: documentsComplete ? 'completed' : hasRequiredDocs ? 'in_progress' : 'pending',
    statusLabel: documentsComplete ? 'Verified' : hasRequiredDocs ? 'In Review' : 'Pending',
    statusColor: documentsComplete ? 'green' : hasRequiredDocs ? 'blue' : 'yellow',
    isRequired: true,
    isComplete: documentsComplete,
    completedAt: null,
    expiresAt: null,
    order: order++,
    category: 'document',
    actionUrl: documentsComplete ? null : '/documents/upload',
    actionLabel: documentsComplete ? null : 'Upload Documents',
  })

  // Bank account linking step
  const hasBankAccount = data.bankAccounts.length > 0
  const hasVerifiedBank = data.bankAccounts.some((a) => a.isVerified)
  steps.push({
    id: 'bank_linking',
    name: 'Bank Account Linking',
    description: 'Link your bank account for verification',
    status: hasVerifiedBank ? 'completed' : hasBankAccount ? 'in_progress' : 'pending',
    statusLabel: hasVerifiedBank ? 'Verified' : hasBankAccount ? 'Pending Verification' : 'Not Linked',
    statusColor: hasVerifiedBank ? 'green' : hasBankAccount ? 'blue' : 'yellow',
    isRequired: false,
    isComplete: hasVerifiedBank,
    completedAt: null,
    expiresAt: null,
    order: order++,
    category: 'bank',
    actionUrl: hasVerifiedBank ? null : '/bank-accounts/link',
    actionLabel: hasVerifiedBank ? null : 'Link Bank Account',
  })

  // Sponsor attestation step
  const hasAttestation = data.attestations.length > 0
  const hasVerifiedAttestation = data.attestations.some((a) => a.isVerified)
  steps.push({
    id: 'sponsor_attestation',
    name: 'Sponsor Attestation',
    description: 'Get attestation from your sponsor',
    status: hasVerifiedAttestation ? 'completed' : hasAttestation ? 'in_progress' : 'pending',
    statusLabel: hasVerifiedAttestation ? 'Attested' : hasAttestation ? 'Pending' : 'No Attestation',
    statusColor: hasVerifiedAttestation ? 'green' : hasAttestation ? 'blue' : 'gray',
    isRequired: false,
    isComplete: hasVerifiedAttestation,
    completedAt: null,
    expiresAt: null,
    order: order++,
    category: 'sponsorship',
    actionUrl: null,
    actionLabel: null,
  })

  return steps
}

/**
 * Get identity step status
 */
function getIdentityStepStatus(
  identity: IdentityVerification | null
): 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped' {
  if (!identity) return 'pending'
  if (identity.isComplete) return 'completed'
  if (identity.isFailed) return 'failed'
  if (identity.status.isInProgress()) return 'in_progress'
  return 'pending'
}

/**
 * Get step status label
 */
function getStepStatusLabel(status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped'): string {
  const labels: Record<string, string> = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Complete',
    failed: 'Failed',
    skipped: 'Skipped',
  }
  return labels[status] ?? status
}

/**
 * Get step status color
 */
function getStepStatusColor(status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped'): StatusColor {
  const colors: Record<string, StatusColor> = {
    pending: 'yellow',
    in_progress: 'blue',
    completed: 'green',
    failed: 'red',
    skipped: 'gray',
  }
  return colors[status] ?? 'gray'
}

/**
 * Map to IdentityVerificationDTO
 */
export function toIdentityVerificationDTO(
  identity: IdentityVerification | null
): IdentityVerificationDTO {
  if (!identity) {
    return {
      status: 'pending',
      statusLabel: 'Not Started',
      statusColor: 'gray',
      bvnVerified: false,
      bvnMasked: null,
      ninVerified: false,
      ninMasked: null,
      faceVerified: false,
      overallScore: null,
      confidenceLevel: null,
      verifiedName: null,
      nameMatchScore: null,
      verifiedAt: null,
      expiresAt: null,
      canRetry: true,
      attemptCount: 0,
      maxAttempts: 3,
    }
  }

  const rawStatus = identity.status.value as 'pending' | 'in_progress' | 'verified' | 'failed' | 'expired' | 'bvn_verified' | 'nin_verified' | 'face_verified' | 'completed'

  // Map internal status values to DTO-allowed status values
  const statusMapping: Record<string, 'pending' | 'in_progress' | 'verified' | 'failed' | 'expired'> = {
    pending: 'pending',
    in_progress: 'in_progress',
    bvn_verified: 'in_progress',
    nin_verified: 'in_progress',
    face_verified: 'in_progress',
    verified: 'verified',
    completed: 'verified',
    failed: 'failed',
    expired: 'expired',
  }
  const status: 'pending' | 'in_progress' | 'verified' | 'failed' | 'expired' = statusMapping[rawStatus] ?? 'pending'

  const statusLabels: Record<string, string> = {
    pending: 'Pending',
    in_progress: 'In Progress',
    bvn_verified: 'BVN Verified',
    nin_verified: 'NIN Verified',
    face_verified: 'Face Verified',
    completed: 'Verified',
    verified: 'Verified',
    failed: 'Failed',
    expired: 'Expired',
  }
  const statusColors: Record<string, StatusColor> = {
    pending: 'yellow',
    in_progress: 'blue',
    bvn_verified: 'blue',
    nin_verified: 'blue',
    face_verified: 'blue',
    verified: 'green',
    completed: 'green',
    failed: 'red',
    expired: 'gray',
  }

  return {
    status: identity.isComplete ? 'verified' : status,
    statusLabel: statusLabels[identity.status.value] ?? 'Unknown',
    statusColor: statusColors[identity.status.value] ?? 'gray',
    bvnVerified: identity.bvnResult?.verified ?? false,
    bvnMasked: identity.bvn?.masked ?? null,
    ninVerified: identity.ninResult?.verified ?? false,
    ninMasked: identity.nin?.masked ?? null,
    faceVerified: identity.faceResult?.verified ?? false,
    overallScore: identity.overallScore ?? null,
    confidenceLevel: getConfidenceLevel(identity.overallScore),
    verifiedName: identity.verifiedName ?? null,
    nameMatchScore: identity.bvnResult?.nameMatch.similarityScore ?? identity.ninResult?.nameMatch.similarityScore ?? null,
    verifiedAt: identity.completedAt?.toISOString() ?? null,
    expiresAt: identity.expiresAt?.toISOString() ?? null,
    canRetry: identity.status.canRetry ?? true,
    attemptCount: identity.attemptCount,
    maxAttempts: 3,
  }
}

/**
 * Get confidence level from score
 */
function getConfidenceLevel(score: number | undefined): 'high' | 'medium' | 'low' | null {
  if (score === undefined || score === null) return null
  if (score >= 80) return 'high'
  if (score >= 60) return 'medium'
  return 'low'
}

/**
 * Map to DocumentVerificationSummaryDTO
 */
export function toDocumentVerificationSummaryDTO(
  documents: Document[]
): DocumentVerificationSummaryDTO {
  const verified = documents.filter((d) => d.status.isVerified()).length
  const pending = documents.filter((d) => d.status.isProcessing() || d.status.isAnalyzed()).length
  const rejected = documents.filter((d) => d.status.isRejected()).length

  // Define required document types
  const requiredTypes: DocumentTypeRequirementDTO[] = [
    {
      type: 'bank_statement',
      label: 'Bank Statement',
      isRequired: true,
      isSubmitted: documents.some((d) => d.documentType.value === 'bank_statement'),
      isVerified: documents.some((d) => d.documentType.value === 'bank_statement' && d.status.isVerified()),
      documentId: documents.find((d) => d.documentType.value === 'bank_statement')?.id.value ?? null,
      status: getDocTypeStatus(documents, 'bank_statement'),
      statusLabel: getDocTypeStatusLabel(documents, 'bank_statement'),
      statusColor: getDocTypeStatusColor(documents, 'bank_statement'),
    },
    {
      type: 'proof_of_funds',
      label: 'Proof of Funds',
      isRequired: true,
      isSubmitted: documents.some((d) => d.documentType.value === 'proof_of_funds'),
      isVerified: documents.some((d) => d.documentType.value === 'proof_of_funds' && d.status.isVerified()),
      documentId: documents.find((d) => d.documentType.value === 'proof_of_funds')?.id.value ?? null,
      status: getDocTypeStatus(documents, 'proof_of_funds'),
      statusLabel: getDocTypeStatusLabel(documents, 'proof_of_funds'),
      statusColor: getDocTypeStatusColor(documents, 'proof_of_funds'),
    },
    {
      type: 'sponsorship_letter',
      label: 'Sponsorship Letter',
      isRequired: false,
      isSubmitted: documents.some((d) => d.documentType.value === 'sponsorship_letter'),
      isVerified: documents.some((d) => d.documentType.value === 'sponsorship_letter' && d.status.isVerified()),
      documentId: documents.find((d) => d.documentType.value === 'sponsorship_letter')?.id.value ?? null,
      status: getDocTypeStatus(documents, 'sponsorship_letter'),
      statusLabel: getDocTypeStatusLabel(documents, 'sponsorship_letter'),
      statusColor: getDocTypeStatusColor(documents, 'sponsorship_letter'),
    },
  ]

  const requiredSubmitted = requiredTypes.filter((t) => t.isRequired && t.isSubmitted).length
  const requiredTotal = requiredTypes.filter((t) => t.isRequired).length
  const progress = requiredTotal > 0 ? Math.round((requiredSubmitted / requiredTotal) * 100) : 0

  return {
    totalDocuments: documents.length,
    verifiedDocuments: verified,
    pendingDocuments: pending,
    rejectedDocuments: rejected,
    progress,
    requiredTypes,
  }
}

function getDocTypeStatus(
  documents: Document[],
  type: string
): 'not_submitted' | 'pending' | 'verified' | 'rejected' {
  const doc = documents.find((d) => d.documentType.value === type)
  if (!doc) return 'not_submitted'
  if (doc.status.isVerified()) return 'verified'
  if (doc.status.isRejected()) return 'rejected'
  return 'pending'
}

function getDocTypeStatusLabel(documents: Document[], type: string): string {
  const status = getDocTypeStatus(documents, type)
  const labels: Record<string, string> = {
    not_submitted: 'Not Submitted',
    pending: 'Under Review',
    verified: 'Verified',
    rejected: 'Rejected',
  }
  return labels[status] ?? status
}

function getDocTypeStatusColor(documents: Document[], type: string): StatusColor {
  const status = getDocTypeStatus(documents, type)
  const colors: Record<string, StatusColor> = {
    not_submitted: 'gray',
    pending: 'yellow',
    verified: 'green',
    rejected: 'red',
  }
  return colors[status] ?? 'gray'
}

/**
 * Map to BankVerificationSummaryDTO
 */
export function toBankVerificationSummaryDTO(
  accounts: Array<{ isVerified: boolean; balanceCents: number }>
): BankVerificationSummaryDTO {
  const verified = accounts.filter((a) => a.isVerified).length
  const totalBalance = accounts.reduce((sum, a) => sum + a.balanceCents, 0)

  return {
    totalAccounts: accounts.length,
    verifiedAccounts: verified,
    linkedAccounts: accounts.length,
    hasVerifiedAccount: verified > 0,
    primaryAccountId: null,
    totalBalanceCents: totalBalance,
    totalBalanceFormatted: formatCurrency(totalBalance, 'NGN'),
    currency: 'NGN',
    lastSyncedAt: null,
  }
}

/**
 * Map to AttestationVerificationSummaryDTO
 */
export function toAttestationVerificationSummaryDTO(
  attestations: Array<{ isVerified: boolean; amountCents: number }>
): AttestationVerificationSummaryDTO {
  const verified = attestations.filter((a) => a.isVerified).length
  const pending = attestations.length - verified
  const totalAmount = attestations
    .filter((a) => a.isVerified)
    .reduce((sum, a) => sum + a.amountCents, 0)

  return {
    totalAttestations: attestations.length,
    verifiedAttestations: verified,
    pendingAttestations: pending,
    hasVerifiedAttestation: verified > 0,
    totalAttestedAmountCents: totalAmount,
    totalAttestedAmountFormatted: formatCurrency(totalAmount, 'NGN'),
    currency: 'NGN',
  }
}

/**
 * Map to TrustScoreDTO
 */
export function toTrustScoreDTO(score: number): TrustScoreDTO {
  const level = getTrustScoreLevel(score)

  return {
    score,
    level,
    levelLabel: getTrustScoreLevelLabel(level),
    levelColor: getTrustScoreLevelColor(level),
    breakdown: {
      identityScore: 0,
      documentScore: 0,
      bankScore: 0,
      sponsorshipScore: 0,
      historyScore: 0,
    },
    lastCalculatedAt: new Date().toISOString(),
  }
}

function getTrustScoreLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
  if (score >= 80) return 'excellent'
  if (score >= 60) return 'good'
  if (score >= 40) return 'fair'
  return 'poor'
}

function getTrustScoreLevelLabel(level: 'excellent' | 'good' | 'fair' | 'poor'): string {
  const labels: Record<string, string> = {
    excellent: 'Excellent',
    good: 'Good',
    fair: 'Fair',
    poor: 'Poor',
  }
  return labels[level] ?? level
}

function getTrustScoreLevelColor(level: 'excellent' | 'good' | 'fair' | 'poor'): StatusColor {
  const colors: Record<string, StatusColor> = {
    excellent: 'green',
    good: 'blue',
    fair: 'yellow',
    poor: 'red',
  }
  return colors[level] ?? 'gray'
}

/**
 * Map to VerificationSummaryDTO (compact)
 */
export function toVerificationSummaryDTO(
  user: User,
  data: {
    identityVerification?: IdentityVerification | null
    documents?: Document[]
    bankAccounts?: Array<{ isVerified: boolean }>
    trustScore?: number | null
  }
): VerificationSummaryDTO {
  const tier = determineVerificationTier(user, data)
  const progress = calculateVerificationProgress(user, data)

  return {
    tier: tier ? getVerificationTierInfo(tier) : null,
    progress,
    isVerified: progress >= 100,
    trustScore: data.trustScore ?? null,
    lastVerifiedAt: data.identityVerification?.completedAt?.toISOString() ?? null,
  }
}

// =============================================================================
// Financial Mappers
// =============================================================================

/**
 * Map to FinancialProfileDTO
 */
export function toFinancialProfileDTO(data: {
  bankAccounts: Array<{
    id: string
    bankName: string
    bankCode: string
    accountNumberMasked: string
    accountName: string
    balanceCents: number
    currency: string
    isVerified: boolean
    isPrimary: boolean
    lastSyncedAt: Date | null
    status: 'active' | 'pending' | 'disconnected' | 'error'
  }>
  attestations: Array<{ isVerified: boolean; amountCents: number }>
  sponsorships: Array<{ commitmentCents: number | null; status: string }>
}): FinancialProfileDTO {
  const bankAccounts = data.bankAccounts.map(toBankAccountDTO)
  const summary = toFinancialSummaryDTO(data)
  const fundingSources = buildFundingSources(data)

  return {
    summary,
    bankAccounts,
    fundingSources,
    targetFunding: null, // Would need additional data
    monthlyBreakdown: [],
    primaryCurrency: 'NGN',
  }
}

/**
 * Map bank account to DTO
 */
export function toBankAccountDTO(account: {
  id: string
  bankName: string
  bankCode: string
  accountNumberMasked: string
  accountName: string
  balanceCents: number
  currency: string
  isVerified: boolean
  isPrimary: boolean
  lastSyncedAt: Date | null
  status: 'active' | 'pending' | 'disconnected' | 'error'
}): BankAccountDTO {
  const statusLabels: Record<string, string> = {
    active: 'Active',
    pending: 'Pending Verification',
    disconnected: 'Disconnected',
    error: 'Error',
  }
  const statusColors: Record<string, StatusColor> = {
    active: 'green',
    pending: 'yellow',
    disconnected: 'gray',
    error: 'red',
  }

  return {
    id: account.id,
    bankName: account.bankName,
    bankCode: account.bankCode,
    accountNumberMasked: account.accountNumberMasked,
    accountName: account.accountName,
    isVerified: account.isVerified,
    isPrimary: account.isPrimary,
    balanceCents: account.balanceCents,
    balanceFormatted: formatCurrency(account.balanceCents, account.currency),
    currency: account.currency,
    lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null,
    status: account.status,
    statusLabel: statusLabels[account.status] ?? account.status,
    statusColor: statusColors[account.status] ?? 'gray',
  }
}

/**
 * Map to FinancialSummaryDTO
 */
export function toFinancialSummaryDTO(data: {
  bankAccounts?: Array<{ balanceCents: number; isVerified: boolean }>
  attestations?: Array<{ isVerified: boolean; amountCents: number }>
  sponsorships?: Array<{ commitmentCents: number | null; status: string }>
}): FinancialSummaryDTO {
  const bankBalance = data.bankAccounts?.reduce((sum, a) => sum + a.balanceCents, 0) ?? 0
  const verifiedBankBalance = data.bankAccounts
    ?.filter((a) => a.isVerified)
    .reduce((sum, a) => sum + a.balanceCents, 0) ?? 0

  const sponsorCommitments = data.sponsorships
    ?.filter((s) => s.status === 'accepted')
    .reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0) ?? 0

  const attestedAmount = data.attestations
    ?.filter((a) => a.isVerified)
    .reduce((sum, a) => sum + a.amountCents, 0) ?? 0

  const totalFunds = bankBalance + sponsorCommitments
  const verifiedFunds = verifiedBankBalance + attestedAmount

  return {
    totalFundsCents: totalFunds,
    totalFundsFormatted: formatCurrency(totalFunds, 'NGN'),
    verifiedFundsCents: verifiedFunds,
    verifiedFundsFormatted: formatCurrency(verifiedFunds, 'NGN'),
    unverifiedFundsCents: totalFunds - verifiedFunds,
    unverifiedFundsFormatted: formatCurrency(totalFunds - verifiedFunds, 'NGN'),
    currency: 'NGN',
    fundingSufficiency: null,
    lastUpdatedAt: new Date().toISOString(),
  }
}

/**
 * Build funding sources breakdown
 */
function buildFundingSources(data: {
  bankAccounts?: Array<{ balanceCents: number; isVerified: boolean }>
  sponsorships?: Array<{ commitmentCents: number | null; status: string }>
}): FundingSourceDTO[] {
  const sources: FundingSourceDTO[] = []

  // Personal savings from bank accounts
  const bankTotal = data.bankAccounts?.reduce((sum, a) => sum + a.balanceCents, 0) ?? 0
  if (bankTotal > 0) {
    sources.push({
      source: 'personal_savings',
      sourceLabel: 'Personal Savings',
      amountCents: bankTotal,
      amountFormatted: formatCurrency(bankTotal, 'NGN'),
      percentage: 0, // Calculated later
      isVerified: data.bankAccounts?.some((a) => a.isVerified) ?? false,
      details: null,
    })
  }

  // Sponsor commitments
  const sponsorTotal = data.sponsorships
    ?.filter((s) => s.status === 'accepted')
    .reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0) ?? 0
  if (sponsorTotal > 0) {
    sources.push({
      source: 'sponsor',
      sourceLabel: 'Sponsor Support',
      amountCents: sponsorTotal,
      amountFormatted: formatCurrency(sponsorTotal, 'NGN'),
      percentage: 0,
      isVerified: false,
      details: null,
    })
  }

  // Calculate percentages
  const total = sources.reduce((sum, s) => sum + s.amountCents, 0)
  sources.forEach((s) => {
    s.percentage = total > 0 ? Math.round((s.amountCents / total) * 100) : 0
  })

  return sources
}

/**
 * Map to sponsorship summary for student
 */
function toSponsorshipSummaryDTO(data: {
  sponsorships?: Array<{ status: string; commitmentCents: number | null }>
  pendingInvitations?: number
}): { totalSponsors: number; activeSponsors: number; pendingInvitations: number; totalCommitmentCents: number; totalCommitmentFormatted: string } {
  const sponsorships = data.sponsorships ?? []
  const active = sponsorships.filter((s) => s.status === 'accepted')
  const totalCommitment = active.reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0)

  return {
    totalSponsors: sponsorships.length,
    activeSponsors: active.length,
    pendingInvitations: data.pendingInvitations ?? 0,
    totalCommitmentCents: totalCommitment,
    totalCommitmentFormatted: formatCurrency(totalCommitment, 'NGN'),
  }
}

// =============================================================================
// Documents & Applications Mappers
// =============================================================================

/**
 * Map to DocumentsOverviewDTO
 */
export function toDocumentsOverviewDTO(documents: Document[]): DocumentsOverviewDTO {
  const verified = documents.filter((d) => d.status.isVerified())
  const pending = documents.filter((d) => d.status.isProcessing() || d.status.isUploaded())

  // Check for expiring documents (within 30 days)
  const thirtyDaysFromNow = new Date()
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

  const expiring = documents.filter((_d) => {
    // Would need expiration date from document
    return false
  })

  const recentDocuments = documents
    .slice(0, 5)
    .map((doc) => toDocumentSummaryDTO(doc))

  const byType = groupDocumentsByType(documents)
  const storageUsed = calculateStorageUsage(documents)

  return {
    totalDocuments: documents.length,
    verifiedDocuments: verified.length,
    pendingDocuments: pending.length,
    expiringDocuments: expiring.length,
    recentDocuments,
    byType,
    storageUsed,
  }
}

/**
 * Map to DocumentSummaryDTO
 */
export function toDocumentSummaryDTO(doc: Document): DocumentSummaryDTO {
  const version = doc.currentVersion
  const statusColors: Record<string, StatusColor> = {
    uploaded: 'yellow',
    processing: 'blue',
    analyzed: 'blue',
    verified: 'green',
    rejected: 'red',
    archived: 'gray',
    expired: 'gray',
  }

  return {
    id: doc.id.value,
    name: doc.name ?? version.fileName,
    type: doc.documentType.value,
    typeLabel: doc.documentType.label,
    status: doc.status.value,
    statusLabel: doc.status.label,
    statusColor: statusColors[doc.status.value] ?? 'gray',
    uploadedAt: doc.auditInfo.createdAt.toISOString(),
    verifiedAt: null, // Would need from verification
    expiresAt: null,
    isExpiringSoon: false,
    thumbnailUrl: null,
    fileSizeBytes: version.fileSizeBytes,
    fileSizeFormatted: formatFileSize(version.fileSizeBytes),
  }
}

/**
 * Group documents by type
 */
function groupDocumentsByType(documents: Document[]): DocumentsByTypeDTO[] {
  const typeMap = new Map<string, Document[]>()

  documents.forEach((doc) => {
    const type = doc.documentType.value
    if (!typeMap.has(type)) {
      typeMap.set(type, [])
    }
    const docs = typeMap.get(type)
    if (docs) {
      docs.push(doc)
    }
  })

  return Array.from(typeMap.entries()).map(([type, docs]) => {
    const verified = docs.filter((d) => d.status.isVerified())
    const latest = docs[0] // Assume sorted by date

    return {
      type,
      typeLabel: docs[0]?.documentType.label ?? type,
      count: docs.length,
      verifiedCount: verified.length,
      isRequired: type === 'bank_statement' || type === 'proof_of_funds',
      latestDocument: latest ? toDocumentSummaryDTO(latest) : null,
    }
  })
}

/**
 * Calculate storage usage
 */
function calculateStorageUsage(documents: Document[]): StorageUsageDTO {
  const usedBytes = documents.reduce((sum, doc) => sum + doc.currentVersion.fileSizeBytes, 0)
  const limitBytes = 100 * 1024 * 1024 // 100 MB limit

  return {
    usedBytes,
    usedFormatted: formatFileSize(usedBytes),
    limitBytes,
    limitFormatted: formatFileSize(limitBytes),
    percentageUsed: Math.round((usedBytes / limitBytes) * 100),
  }
}

/**
 * Map to SponsorshipsOverviewDTO
 */
export function toSponsorshipsOverviewDTO(data: {
  sponsorships: Array<{
    id: string
    sponsorId: string
    sponsorName: string
    sponsorEmail: string
    sponsorAvatar?: string | null
    relationship: string
    status: string
    commitmentCents: number | null
    commitmentPeriod: string | null
    isKycVerified: boolean
    hasActiveAttestation: boolean
    lastAttestationAt?: Date | null
    createdAt: Date
  }>
  pendingInvitations: number
}): SponsorshipsOverviewDTO {
  const active = data.sponsorships.filter((s) => s.status === 'accepted')
  const totalCommitment = active.reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0)
  const monthlyCommitment = active
    .filter((s) => s.commitmentPeriod === 'monthly')
    .reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0)

  const sponsors = data.sponsorships.map((s) => toSponsorSummaryDTO(s))

  return {
    totalSponsors: data.sponsorships.length,
    activeSponsors: active.length,
    pendingInvitations: data.pendingInvitations,
    totalCommitmentCents: totalCommitment,
    totalCommitmentFormatted: formatCurrency(totalCommitment, 'NGN'),
    monthlyCommitmentCents: monthlyCommitment,
    monthlyCommitmentFormatted: formatCurrency(monthlyCommitment, 'NGN'),
    currency: 'NGN',
    sponsors,
    recentActivity: [],
  }
}

/**
 * Map to SponsorSummaryDTO
 */
export function toSponsorSummaryDTO(sponsor: {
  id: string
  sponsorId: string
  sponsorName: string
  sponsorEmail: string
  sponsorAvatar?: string | null
  relationship: string
  status: string
  commitmentCents: number | null
  commitmentPeriod: string | null
  isKycVerified: boolean
  hasActiveAttestation: boolean
  lastAttestationAt?: Date | null
  createdAt: Date
}): SponsorSummaryDTO {
  const statusLabels: Record<string, string> = {
    pending: 'Pending',
    accepted: 'Active',
    declined: 'Declined',
    revoked: 'Terminated',
  }
  const statusColors: Record<string, StatusColor> = {
    pending: 'yellow',
    accepted: 'green',
    declined: 'gray',
    revoked: 'red',
  }
  const periodLabels: Record<string, string> = {
    one_time: 'One-time',
    monthly: 'Monthly',
    semester: 'Per Semester',
    annual: 'Annually',
  }

  return {
    id: sponsor.id,
    sponsorId: sponsor.sponsorId,
    name: sponsor.sponsorName,
    email: sponsor.sponsorEmail,
    avatar: sponsor.sponsorAvatar ?? null,
    relationship: sponsor.relationship,
    relationshipLabel: sponsor.relationship, // Would need lookup
    status: sponsor.status,
    statusLabel: statusLabels[sponsor.status] ?? sponsor.status,
    statusColor: statusColors[sponsor.status] ?? 'gray',
    commitmentCents: sponsor.commitmentCents,
    commitmentFormatted: sponsor.commitmentCents ? formatCurrency(sponsor.commitmentCents, 'NGN') : null,
    commitmentPeriod: sponsor.commitmentPeriod,
    commitmentPeriodLabel: sponsor.commitmentPeriod ? periodLabels[sponsor.commitmentPeriod] ?? sponsor.commitmentPeriod : null,
    isKycVerified: sponsor.isKycVerified,
    hasActiveAttestation: sponsor.hasActiveAttestation,
    lastAttestationAt: sponsor.lastAttestationAt?.toISOString() ?? null,
    sponsorshipCreatedAt: sponsor.createdAt.toISOString(),
  }
}

/**
 * Map to ApplicationsOverviewDTO
 */
export function toApplicationsOverviewDTO(
  applications: Array<{
    id: string
    universityName: string
    programName: string
    status: string
    deadline: Date | null
    submittedAt: Date | null
  }>
): ApplicationsOverviewDTO {
  const active = applications.filter((a) => !['accepted', 'rejected', 'withdrawn'].includes(a.status))
  const submitted = applications.filter((a) => a.submittedAt !== null)
  const accepted = applications.filter((a) => a.status === 'accepted')
  const rejected = applications.filter((a) => a.status === 'rejected')

  return {
    totalApplications: applications.length,
    activeApplications: active.length,
    submittedApplications: submitted.length,
    acceptedApplications: accepted.length,
    rejectedApplications: rejected.length,
    applications: [], // Would need full mapping
  }
}

/**
 * Map to DashboardStatsDTO
 */
export function toDashboardStatsDTO(
  user: User,
  data: {
    documents: Document[]
    sponsorships: Array<{ status: string; commitmentCents: number | null }>
    bankAccounts: Array<{ balanceCents: number; isVerified: boolean }>
    attestations: Array<{ isVerified: boolean; amountCents: number }>
    actionItems: ActionItemDTO[]
    trustScore: number | null
  }
): DashboardStatsDTO {
  const verifiedDocs = data.documents.filter((d) => d.status.isVerified()).length
  const activeSponsorships = data.sponsorships.filter((s) => s.status === 'accepted')

  const bankBalance = data.bankAccounts.reduce((sum, a) => sum + a.balanceCents, 0)
  const verifiedBalance = data.bankAccounts
    .filter((a) => a.isVerified)
    .reduce((sum, a) => sum + a.balanceCents, 0)

  const sponsorCommitments = activeSponsorships.reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0)
  const attestedAmount = data.attestations
    .filter((a) => a.isVerified)
    .reduce((sum, a) => sum + a.amountCents, 0)

  const totalFunding = bankBalance + sponsorCommitments
  const verifiedFunding = verifiedBalance + attestedAmount

  return {
    verificationProgress: calculateVerificationProgress(user, data),
    documentCount: data.documents.length,
    verifiedDocumentCount: verifiedDocs,
    sponsorCount: data.sponsorships.length,
    activeSponsorCount: activeSponsorships.length,
    totalFundingCents: totalFunding,
    totalFundingFormatted: formatCurrency(totalFunding, 'NGN'),
    verifiedFundingCents: verifiedFunding,
    verifiedFundingFormatted: formatCurrency(verifiedFunding, 'NGN'),
    applicationCount: 0,
    pendingActionCount: data.actionItems.length,
    trustScore: data.trustScore,
    lastActivityAt: user.lastLoginAt?.toISOString() ?? null,
  }
}

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Calculate overall verification progress
 */
export function calculateVerificationProgress(
  user: User,
  data: {
    identityVerification?: IdentityVerification | null
    documents?: Document[]
    bankAccounts?: Array<{ isVerified: boolean }>
    attestations?: Array<{ isVerified: boolean }>
  }
): number {
  let completed = 0
  const total = 5 // Total verification steps

  // Email verified
  if (user.onboarding.emailVerified) completed++

  // Profile completed
  if (user.onboarding.profileCompleted) completed++

  // Identity verified
  if (data.identityVerification?.isComplete) completed++

  // Documents verified
  const hasVerifiedDoc = data.documents?.some((d) => d.status.isVerified()) ?? false
  if (hasVerifiedDoc) completed++

  // Bank linked (optional but contributes)
  const hasVerifiedBank = data.bankAccounts?.some((a) => a.isVerified) ?? false
  if (hasVerifiedBank) completed++

  return Math.round((completed / total) * 100)
}

/**
 * Determine verification tier based on completed verifications
 */
export function determineVerificationTier(
  _user: User,
  data: {
    identityVerification?: IdentityVerification | null
    documents?: Document[]
    bankAccounts?: Array<{ isVerified: boolean }>
    attestations?: Array<{ isVerified: boolean }>
  }
): 'ai_only' | 'bank_confirmed' | 'full' | null {
  const hasVerifiedDoc = data.documents?.some((d) => d.status.isVerified()) ?? false
  const hasVerifiedBank = data.bankAccounts?.some((a) => a.isVerified) ?? false
  const hasVerifiedAttestation = data.attestations?.some((a) => a.isVerified) ?? false
  const identityComplete = data.identityVerification?.isComplete ?? false

  if (hasVerifiedDoc && hasVerifiedBank && hasVerifiedAttestation && identityComplete) {
    return 'full'
  }
  if (hasVerifiedDoc && hasVerifiedBank) {
    return 'bank_confirmed'
  }
  if (hasVerifiedDoc) {
    return 'ai_only'
  }
  return null
}

/**
 * Get next verification tier
 */
function getNextTier(
  currentTier: 'ai_only' | 'bank_confirmed' | 'full' | null
): 'ai_only' | 'bank_confirmed' | 'full' | null {
  if (!currentTier) return 'ai_only'
  if (currentTier === 'ai_only') return 'bank_confirmed'
  if (currentTier === 'bank_confirmed') return 'full'
  return null
}

/**
 * Calculate total funding
 */
function calculateTotalFunding(data: {
  bankAccounts: Array<{ balanceCents: number }>
  sponsorships: Array<{ commitmentCents: number | null; status: string }>
}): number {
  const bankBalance = data.bankAccounts.reduce((sum, a) => sum + a.balanceCents, 0)
  const sponsorCommitments = data.sponsorships
    .filter((s) => s.status === 'accepted')
    .reduce((sum, s) => sum + (s.commitmentCents ?? 0), 0)
  return bankBalance + sponsorCommitments
}

/**
 * Get last verified timestamp
 */
function getLastVerifiedAt(data: { identityVerification: IdentityVerification | null }): string | null {
  return data.identityVerification?.completedAt?.toISOString() ?? null
}

/**
 * Get next document expiration
 */
function getNextExpirationAt(_documents: Document[]): string | null {
  // Would need expiration dates from documents
  return null
}
