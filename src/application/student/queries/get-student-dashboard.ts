/**
 * Get Student Dashboard Query
 *
 * Retrieves comprehensive dashboard data for a student including:
 * - Verification progress and status
 * - Recent documents
 * - Sponsorship information
 * - Financial profile
 * - Action items
 * - Recent activity
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { ISponsorshipRepository, ISponsorInvitationRepository, IAttestationRepository } from '@/domain/sponsorship/repositories'
import type { IBankAccountRepository } from '@/domain/banking/repositories'
import type { StudentDashboardDTO, ActionItemDTO, ActivityItemDTO } from '../dto'
import { toStudentDashboardDTO } from './mappers'
import type { Document } from '@/domain/document/aggregates/document'
import type { IdentityVerification } from '@/domain/identity/aggregates/identity-verification'
import type { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'
import type { BankAccount } from '@/domain/banking/aggregates/bank-account'

/**
 * Query to get student dashboard data
 */
export class GetStudentDashboardQuery extends BaseQuery<StudentDashboardDTO> {
  readonly queryType = 'student.getDashboard'

  constructor(
    readonly studentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Repository dependencies for the handler
 */
export interface GetStudentDashboardDependencies {
  userRepository: IUserRepository
  documentRepository: IDocumentRepository
  identityRepository: IIdentityVerificationRepository
  sponsorshipRepository: ISponsorshipRepository
  invitationRepository: ISponsorInvitationRepository
  attestationRepository: IAttestationRepository
  bankAccountRepository: IBankAccountRepository
}

/**
 * Handler for GetStudentDashboardQuery
 */
export class GetStudentDashboardHandler
  implements IQueryHandler<GetStudentDashboardQuery, StudentDashboardDTO>
{
  readonly handlesQuery = 'student.getDashboard'

  constructor(private readonly deps: GetStudentDashboardDependencies) {}

  async execute(
    query: GetStudentDashboardQuery
  ): Promise<Result<StudentDashboardDTO, ApplicationError>> {
    // 1. Validate student ID
    const userIdResult = UserId.create(query.studentId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID format'
        )
      )
    }

    const userId = userIdResult.value

    // 2. Find the user
    const userResult = await this.deps.userRepository.findById(userId)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Student not found: ${query.studentId}`
        )
      )
    }

    const user = userResult.value

    // 3. Verify user is a student
    if (!user.role.isStudent()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User is not a student'
        )
      )
    }

    // 4. Fetch all dashboard data in parallel
    const [
      documents,
      identityVerification,
      sponsorships,
      pendingInvitations,
      bankAccounts,
      attestations,
    ] = await Promise.all([
      this.fetchDocuments(userId),
      this.fetchIdentityVerification(userId),
      this.fetchSponsorships(userId),
      this.fetchPendingInvitations(userId),
      this.fetchBankAccounts(userId),
      this.fetchAttestations(userId),
    ])

    // 5. Build action items based on current state
    const actionItems = this.buildActionItems(user, {
      documents,
      identityVerification,
      sponsorships,
      bankAccounts,
      pendingInvitations,
    })

    // 6. Build recent activity
    const recentActivity = this.buildRecentActivity({
      documents,
      sponsorships,
      attestations,
    })

    // 7. Map to DTO
    const dashboardData = {
      documents,
      identityVerification,
      sponsorships: sponsorships.map((s) => ({
        id: s.id,
        sponsorId: s.sponsorId,
        sponsorName: s.sponsorName,
        sponsorEmail: s.sponsorEmail,
        sponsorAvatar: s.sponsorAvatar,
        relationship: s.relationship,
        status: s.status,
        commitmentCents: s.commitmentCents,
        commitmentPeriod: s.commitmentPeriod,
        isKycVerified: s.isKycVerified,
        hasActiveAttestation: attestations.some(
          (a) => a.sponsorshipId === s.id && a.isVerified
        ),
        lastAttestationAt: attestations.find((a) => a.sponsorshipId === s.id)?.verifiedAt,
        createdAt: s.createdAt,
      })),
      pendingInvitations,
      bankAccounts,
      attestations: attestations.map((a) => ({
        id: a.id,
        isVerified: a.isVerified,
        amountCents: a.amountCents,
      })),
      applications: [], // Would need application repository
      actionItems,
      recentActivity,
      trustScore: null, // Would need trust score service
    }

    const dto = toStudentDashboardDTO(user, dashboardData)

    return Result.ok(dto)
  }

  /**
   * Fetch documents for the student
   */
  private fetchDocuments = async (userId: UserId): Promise<Document[]> => {
    try {
      const result = await this.deps.documentRepository.findByUserId(userId.value)
      return result.documents
    } catch {
      // Log error
    }
    return []
  }

  /**
   * Fetch identity verification for the student
   */
  private fetchIdentityVerification = async (userId: UserId): Promise<IdentityVerification | null> => {
    try {
      const result = await this.deps.identityRepository.findByUserId(userId.value)
      return result
    } catch {
      // Log error
    }
    return null
  }

  /**
   * Fetch sponsorships for the student
   */
  private fetchSponsorships = async (userId: UserId): Promise<
    Array<{
      id: string
      sponsorId: string
      sponsorName: string
      sponsorEmail: string
      sponsorAvatar: string | null
      relationship: string
      status: string
      commitmentCents: number | null
      commitmentPeriod: string | null
      isKycVerified: boolean
      createdAt: Date
    }>
  > => {
    try {
      const result = await this.deps.sponsorshipRepository.findByStudentId(userId.value)
      // Would need to join with user data for sponsor names/emails
      return result.sponsorships.map((s: Sponsorship) => ({
        id: s.id.value,
        sponsorId: s.sponsorId.value,
        sponsorName: 'Sponsor', // Placeholder - would need user lookup
        sponsorEmail: '',
        sponsorAvatar: null,
        relationship: s.relationship.value,
        status: s.status.value,
        commitmentCents: s.commitment?.amountCents ?? null,
        commitmentPeriod: s.commitment?.period ?? null,
        isKycVerified: false,
        createdAt: s.auditInfo.createdAt,
      }))
    } catch {
      // Log error
    }
    return []
  }

  /**
   * Fetch pending invitations count
   */
  private fetchPendingInvitations = async (userId: UserId): Promise<number> => {
    try {
      const result = await this.deps.invitationRepository.findByStudentId(userId.value, {
        filters: { status: 'pending' }
      })
      return result.invitations.length
    } catch {
      // Log error
    }
    return 0
  }

  /**
   * Fetch bank accounts for the student
   */
  private fetchBankAccounts = async (userId: UserId): Promise<
    Array<{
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
  > => {
    try {
      const result = await this.deps.bankAccountRepository.findByUserId(userId.value)
      return result.accounts.map((account: BankAccount) => ({
        id: account.id.value,
        bankName: account.bankName,
        bankCode: account.bankCode.value,
        accountNumberMasked: account.accountNumberMasked.value,
        accountName: account.accountName,
        balanceCents: account.balance?.amountInSmallestUnit ?? 0,
        currency: account.balance?.currency ?? 'NGN',
        isVerified: account.status.isActive(), // Use isActive() instead of isVerified()
        isPrimary: false, // BankAccount doesn't have isPrimary property
        lastSyncedAt: account.lastSyncedAt ?? null,
        status: account.status.value as 'active' | 'pending' | 'disconnected' | 'error',
      }))
    } catch {
      // Log error
    }
    return []
  }

  /**
   * Fetch attestations for the student
   * Note: We need to get attestations through sponsorships since there's no direct findByStudentId method
   */
  private fetchAttestations = async (_userId: UserId): Promise<
    Array<{
      id: string
      sponsorshipId: string
      isVerified: boolean
      amountCents: number
      verifiedAt: Date | null
    }>
  > => {
    // The attestation repository doesn't have a findByStudentId method
    // Attestations would need to be fetched via sponsorship IDs
    // For now, return empty array - this would need to be implemented
    // by iterating through sponsorships and fetching attestations for each
    return []
  }

  /**
   * Build action items based on current state
   */
  private buildActionItems = (
    user: Parameters<typeof toStudentDashboardDTO>[0],
    data: {
      documents: Document[]
      identityVerification: IdentityVerification | null
      sponsorships: Array<{
        id: string
        sponsorId: string
        sponsorName: string
        sponsorEmail: string
        sponsorAvatar: string | null
        relationship: string
        status: string
        commitmentCents: number | null
        commitmentPeriod: string | null
        isKycVerified: boolean
        createdAt: Date
      }>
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
      pendingInvitations: number
    }
  ): ActionItemDTO[] => {
    const items: ActionItemDTO[] = []
    let order = 1

    // Email verification
    if (!user.onboarding.emailVerified) {
      items.push({
        id: `action-${order++}`,
        type: 'verify_email',
        priority: 'high',
        priorityLabel: 'High',
        priorityColor: 'red',
        title: 'Verify Your Email',
        description: 'Please verify your email address to continue with the verification process.',
        actionUrl: '/verify-email',
        actionLabel: 'Verify Email',
        category: 'account',
        categoryLabel: 'Account',
        dueDate: null,
        isOverdue: false,
        createdAt: new Date().toISOString(),
        relatedEntityId: null,
        relatedEntityType: null,
      })
    }

    // Profile completion
    if (!user.onboarding.profileCompleted) {
      items.push({
        id: `action-${order++}`,
        type: 'update_profile',
        priority: 'high',
        priorityLabel: 'High',
        priorityColor: 'red',
        title: 'Complete Your Profile',
        description: 'Add your personal information to complete your profile.',
        actionUrl: '/profile',
        actionLabel: 'Complete Profile',
        category: 'account',
        categoryLabel: 'Account',
        dueDate: null,
        isOverdue: false,
        createdAt: new Date().toISOString(),
        relatedEntityId: null,
        relatedEntityType: null,
      })
    }

    // Identity verification
    if (!data.identityVerification?.isComplete && !data.identityVerification?.status.isInProgress()) {
      items.push({
        id: `action-${order++}`,
        type: 'complete_verification',
        priority: 'high',
        priorityLabel: 'High',
        priorityColor: 'red',
        title: 'Verify Your Identity',
        description: 'Complete identity verification with your BVN or NIN to unlock full features.',
        actionUrl: '/verify-identity',
        actionLabel: 'Start Verification',
        category: 'verification',
        categoryLabel: 'Verification',
        dueDate: null,
        isOverdue: false,
        createdAt: new Date().toISOString(),
        relatedEntityId: null,
        relatedEntityType: null,
      })
    }

    // Document upload
    const hasRequiredDocs = data.documents.some(
      (d: Document) => d.documentType.value === 'bank_statement' || d.documentType.value === 'proof_of_funds'
    )
    if (!hasRequiredDocs) {
      items.push({
        id: `action-${order++}`,
        type: 'upload_document',
        priority: 'medium',
        priorityLabel: 'Medium',
        priorityColor: 'yellow',
        title: 'Upload Financial Documents',
        description: 'Upload your bank statement or proof of funds to verify your financial status.',
        actionUrl: '/documents/upload',
        actionLabel: 'Upload Documents',
        category: 'document',
        categoryLabel: 'Documents',
        dueDate: null,
        isOverdue: false,
        createdAt: new Date().toISOString(),
        relatedEntityId: null,
        relatedEntityType: null,
      })
    }

    // Rejected documents
    const rejectedDocs = data.documents.filter((d: Document) => d.status.isRejected())
    rejectedDocs.forEach((doc: Document) => {
      items.push({
        id: `action-${order++}`,
        type: 'reupload_document',
        priority: 'high',
        priorityLabel: 'High',
        priorityColor: 'red',
        title: `Reupload ${doc.documentType.label}`,
        description: 'Your document was rejected. Please upload a new version.',
        actionUrl: `/documents/${doc.id.value}/reupload`,
        actionLabel: 'Reupload',
        category: 'document',
        categoryLabel: 'Documents',
        dueDate: null,
        isOverdue: false,
        createdAt: new Date().toISOString(),
        relatedEntityId: doc.id.value,
        relatedEntityType: 'document',
      })
    })

    // Bank account linking
    if (data.bankAccounts.length === 0) {
      items.push({
        id: `action-${order++}`,
        type: 'link_bank_account',
        priority: 'medium',
        priorityLabel: 'Medium',
        priorityColor: 'yellow',
        title: 'Link Your Bank Account',
        description: 'Connect your bank account for enhanced verification and real-time balance confirmation.',
        actionUrl: '/bank-accounts/link',
        actionLabel: 'Link Account',
        category: 'verification',
        categoryLabel: 'Verification',
        dueDate: null,
        isOverdue: false,
        createdAt: new Date().toISOString(),
        relatedEntityId: null,
        relatedEntityType: null,
      })
    }

    // Pending sponsorship invitations
    if (data.pendingInvitations > 0) {
      items.push({
        id: `action-${order++}`,
        type: 'respond_to_sponsor',
        priority: 'medium',
        priorityLabel: 'Medium',
        priorityColor: 'yellow',
        title: `${data.pendingInvitations} Pending Sponsor Invitation${data.pendingInvitations > 1 ? 's' : ''}`,
        description: 'You have sponsor invitations waiting for your response.',
        actionUrl: '/sponsorships/invitations',
        actionLabel: 'View Invitations',
        category: 'sponsorship',
        categoryLabel: 'Sponsorship',
        dueDate: null,
        isOverdue: false,
        createdAt: new Date().toISOString(),
        relatedEntityId: null,
        relatedEntityType: null,
      })
    }

    return items
  }

  /**
   * Build recent activity timeline
   */
  private buildRecentActivity = (data: {
    documents: Document[]
    sponsorships: Array<{
      id: string
      sponsorId: string
      sponsorName: string
      sponsorEmail: string
      sponsorAvatar: string | null
      relationship: string
      status: string
      commitmentCents: number | null
      commitmentPeriod: string | null
      isKycVerified: boolean
      createdAt: Date
    }>
    attestations: Array<{
      id: string
      sponsorshipId: string
      isVerified: boolean
      amountCents: number
      verifiedAt: Date | null
    }>
  }): ActivityItemDTO[] => {
    const activities: ActivityItemDTO[] = []

    // Add document activities
    data.documents.forEach((doc: Document) => {
      activities.push({
        id: `activity-doc-${doc.id.value}`,
        type: 'document_uploaded',
        title: 'Document Uploaded',
        description: `Uploaded ${doc.documentType.label}`,
        timestamp: doc.auditInfo.createdAt.toISOString(),
        relativeTime: getRelativeTime(doc.auditInfo.createdAt),
        icon: 'document',
        iconColor: 'blue',
        entityId: doc.id.value,
        entityType: 'document',
        entityUrl: `/documents/${doc.id.value}`,
        actor: null,
      })

      if (doc.status.isVerified()) {
        activities.push({
          id: `activity-doc-verified-${doc.id.value}`,
          type: 'document_verified',
          title: 'Document Verified',
          description: `${doc.documentType.label} was verified`,
          timestamp: doc.auditInfo.updatedAt.toISOString(),
          relativeTime: getRelativeTime(doc.auditInfo.updatedAt),
          icon: 'check-circle',
          iconColor: 'green',
          entityId: doc.id.value,
          entityType: 'document',
          entityUrl: `/documents/${doc.id.value}`,
          actor: { id: 'system', name: 'System', type: 'system', avatar: null },
        })
      }
    })

    // Add sponsorship activities
    data.sponsorships.forEach((sponsorship: {
      id: string
      sponsorId: string
      sponsorName: string
      sponsorEmail: string
      sponsorAvatar: string | null
      relationship: string
      status: string
      commitmentCents: number | null
      commitmentPeriod: string | null
      isKycVerified: boolean
      createdAt: Date
    }) => {
      activities.push({
        id: `activity-sponsor-${sponsorship.id}`,
        type: 'sponsorship_created',
        title: 'Sponsor Added',
        description: `${sponsorship.sponsorName} was added as a sponsor`,
        timestamp: sponsorship.createdAt.toISOString(),
        relativeTime: getRelativeTime(sponsorship.createdAt),
        icon: 'user-plus',
        iconColor: 'blue',
        entityId: sponsorship.id,
        entityType: 'sponsorship',
        entityUrl: `/sponsorships/${sponsorship.id}`,
        actor: { id: sponsorship.sponsorId, name: sponsorship.sponsorName, type: 'sponsor', avatar: sponsorship.sponsorAvatar },
      })
    })

    // Sort by timestamp descending and limit
    return activities
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10)
  }
}

/**
 * Get relative time string
 */
function getRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return date.toLocaleDateString()
}
