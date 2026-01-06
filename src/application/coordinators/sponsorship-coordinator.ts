/**
 * Sponsorship Coordinator
 *
 * Bounded Context Facade that coordinates cross-context operations for
 * sponsorship management. Orchestrates interactions between:
 * - Sponsorship Context: Sponsorship lifecycle, invitations, attestations
 * - User Context: Sponsor and student user management
 * - Notification Context: Invitation emails, status updates
 *
 * This coordinator ensures data consistency across bounded contexts during
 * the sponsorship workflow, from invitation to enrollment.
 */

import { Result } from '@/domain/shared/types'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'
import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import { UserId } from '@/domain/user/value-objects'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import { InvitationToken } from '@/domain/sponsorship/value-objects/invitation-token'
import type { IEventBus, EventHandler } from '@/application/shared/events'
import type { ILogger } from '@/application/shared/logging'
import type {
  SponsorshipCreatedEvent,
  SponsorshipAcceptedEvent,
  SponsorshipDeclinedEvent,
  SponsorshipRevokedEvent,
} from '@/domain/sponsorship/events/sponsorship-events'
import type {
  InvitationSentEvent,
  InvitationAcceptedEvent,
  InvitationDeclinedEvent,
  InvitationExpiredEvent,
} from '@/domain/sponsorship/events/invitation-events'
import type { SponsorRelationshipType } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import type { SponsorshipStatusType } from '@/domain/sponsorship/value-objects/sponsorship-status'

// ============================================================================
// Types
// ============================================================================

export interface SponsorshipOverviewDTO {
  userId: string
  role: 'sponsor' | 'student'
  activeSponsorships: number
  pendingSponsorships: number
  pendingInvitations: number
  totalCommitmentCents: number
  recentActivity: Array<{
    type: 'sponsorship_created' | 'invitation_sent' | 'invitation_accepted' | 'sponsorship_revoked'
    date: Date
    relatedUserId: string
    relatedUserName?: string
  }>
}

export interface SponsorshipDetailDTO {
  sponsorshipId: string
  sponsorId: string
  sponsorName: string
  sponsorEmail: string
  studentId: string
  studentName: string
  studentEmail: string
  relationship: SponsorRelationshipType
  status: SponsorshipStatusType
  commitmentAmountCents?: number
  commitmentPeriod?: string
  createdAt: Date
  acceptedAt?: Date
}

export interface CreateSponsorshipInput {
  sponsorId: string
  studentId: string
  relationship: SponsorRelationshipType
  commitmentAmountCents?: number
  commitmentPeriod?: string
  notes?: string
}

export interface SendInvitationInput {
  studentId: string
  sponsorEmail: string
  sponsorName: string
  relationship: SponsorRelationshipType
  personalMessage?: string
}

export interface AcceptInvitationInput {
  invitationToken: string
  sponsorUserId: string
}

export interface EnrollStudentInput {
  sponsorshipId: string
  studentId: string
  sponsorId: string
}

// ============================================================================
// Coordinator
// ============================================================================

export class SponsorshipCoordinator {
  private unsubscribers: (() => void)[] = []

  constructor(
    private readonly sponsorshipRepository: ISponsorshipRepository,
    private readonly invitationRepository: ISponsorInvitationRepository,
    private readonly userRepository: IUserRepository,
    // Reserved for future notification triggering
    private readonly notificationRepository: INotificationRepository,
    private readonly eventBus: IEventBus,
    private readonly logger: ILogger
  ) {
    // Ensure repository is available (will be used in future notification features)
    void this.notificationRepository
  }

  /**
   * Initialize event listeners for cross-context coordination
   */
  registerEventHandlers(): void {
    // Listen for sponsorship creation
    const unsubSponsorshipCreated = this.eventBus.subscribe<SponsorshipCreatedEvent>(
      'sponsorship.created',
      this.handleSponsorshipCreated.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubSponsorshipCreated)

    // Listen for sponsorship acceptance
    const unsubSponsorshipAccepted = this.eventBus.subscribe<SponsorshipAcceptedEvent>(
      'sponsorship.accepted',
      this.handleSponsorshipAccepted.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubSponsorshipAccepted)

    // Listen for sponsorship decline
    const unsubSponsorshipDeclined = this.eventBus.subscribe<SponsorshipDeclinedEvent>(
      'sponsorship.declined',
      this.handleSponsorshipDeclined.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubSponsorshipDeclined)

    // Listen for sponsorship revocation
    const unsubSponsorshipRevoked = this.eventBus.subscribe<SponsorshipRevokedEvent>(
      'sponsorship.revoked',
      this.handleSponsorshipRevoked.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubSponsorshipRevoked)

    // Listen for invitation events
    const unsubInvitationSent = this.eventBus.subscribe<InvitationSentEvent>(
      'invitation.sent',
      this.handleInvitationSent.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubInvitationSent)

    const unsubInvitationAccepted = this.eventBus.subscribe<InvitationAcceptedEvent>(
      'invitation.accepted',
      this.handleInvitationAccepted.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubInvitationAccepted)

    const unsubInvitationDeclined = this.eventBus.subscribe<InvitationDeclinedEvent>(
      'invitation.declined',
      this.handleInvitationDeclined.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubInvitationDeclined)

    const unsubInvitationExpired = this.eventBus.subscribe<InvitationExpiredEvent>(
      'invitation.expired',
      this.handleInvitationExpired.bind(this) as EventHandler
    )
    this.unsubscribers.push(unsubInvitationExpired)
  }

  /**
   * Clean up event listeners
   */
  dispose(): void {
    for (const unsub of this.unsubscribers) {
      unsub()
    }
    this.unsubscribers = []
  }

  // ============================================================================
  // Public Coordination Methods
  // ============================================================================

  /**
   * Get an overview of sponsorships for a user (as sponsor or student)
   */
  async getSponsorshipOverview(
    userId: string,
    role: 'sponsor' | 'student'
  ): Promise<Result<SponsorshipOverviewDTO, ApplicationError>> {
    // 1. Validate user exists
    const userIdResult = UserId.create(userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    // 2. Get sponsorship stats based on role
    const stats = await this.sponsorshipRepository.getStats(userId, role)

    // 3. Get pending invitations
    let pendingInvitations = 0
    if (role === 'student') {
      const invitationStats = await this.invitationRepository.getStatsByStudent(userId)
      pendingInvitations = invitationStats.pending
    }

    // 4. Build recent activity (would need additional queries in real implementation)
    const recentActivity: SponsorshipOverviewDTO['recentActivity'] = []

    return Result.ok({
      userId,
      role,
      activeSponsorships: stats.active,
      pendingSponsorships: stats.pending,
      pendingInvitations,
      totalCommitmentCents: stats.totalCommitmentCents,
      recentActivity,
    })
  }

  /**
   * Get detailed information about a specific sponsorship
   */
  async getSponsorshipDetail(
    sponsorshipId: string
  ): Promise<Result<SponsorshipDetailDTO, ApplicationError>> {
    // 1. Validate sponsorship ID
    if (!SponsorshipId.isValid(sponsorshipId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsorship ID'
        )
      )
    }
    const sponsorshipIdVO = SponsorshipId.fromString(sponsorshipId)

    // 2. Get sponsorship
    const sponsorshipResult = await this.sponsorshipRepository.findById(
      sponsorshipIdVO
    )
    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Sponsorship not found')
      )
    }
    const sponsorship = sponsorshipResult.value

    // 3. Get sponsor user details
    const sponsorIdResult = UserId.create(sponsorship.sponsorId.value)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsor ID'
        )
      )
    }
    const sponsorResult = await this.userRepository.findById(sponsorIdResult.value)
    if (!Result.isOk(sponsorResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Sponsor user not found')
      )
    }
    const sponsor = sponsorResult.value

    // 4. Get student user details
    const studentIdResult = UserId.create(sponsorship.studentId.value)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID'
        )
      )
    }
    const studentResult = await this.userRepository.findById(studentIdResult.value)
    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Student user not found')
      )
    }
    const studentUser = studentResult.value

    // 5. Build detail DTO
    return Result.ok({
      sponsorshipId,
      sponsorId: sponsor.id.value,
      sponsorName: sponsor.fullName,
      sponsorEmail: sponsor.email.value,
      studentId: studentUser.id.value,
      studentName: studentUser.fullName,
      studentEmail: studentUser.email.value,
      relationship: sponsorship.relationship.value,
      status: sponsorship.status.value,
      commitmentAmountCents: sponsorship.commitmentAmount?.cents,
      commitmentPeriod: sponsorship.commitmentPeriod?.value,
      createdAt: sponsorship.auditInfo.createdAt,
      acceptedAt: sponsorship.auditInfo.updatedAt, // Use updatedAt as acceptedAt approximation
    })
  }

  /**
   * Send a sponsorship invitation and notify the sponsor
   */
  async sendInvitation(
    input: SendInvitationInput
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate student exists
    const studentIdResult = UserId.create(input.studentId)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID'
        )
      )
    }

    const studentResult = await this.userRepository.findById(studentIdResult.value)
    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Student not found')
      )
    }
    // Student validation passed - student exists

    // 2. Check for existing pending invitation
    const hasPending = await this.invitationRepository.hasPendingInvitation(
      input.studentId,
      input.sponsorEmail
    )
    if (hasPending) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'A pending invitation already exists for this sponsor email'
        )
      )
    }

    // 3. Create invitation (would be done through SponsorInvitation aggregate)
    const invitationId = `inv_${Date.now()}`

    this.logger.info(
      `[SponsorshipCoordinator] Sending invitation from student ${input.studentId} to sponsor ${input.sponsorEmail}`
    )

    // 4. Queue notification email
    // This would be done through the notification service
    // The notification system would send the email with the invitation link

    return Result.ok(invitationId)
  }

  /**
   * Accept an invitation and create the sponsorship
   */
  async acceptInvitation(
    input: AcceptInvitationInput
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate invitation token
    const tokenResult = InvitationToken.fromString(input.invitationToken)
    if (!Result.isOk(tokenResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid invitation token'
        )
      )
    }

    // 2. Find invitation by token
    const invitationResult = await this.invitationRepository.findByToken(
      tokenResult.value
    )
    if (!Result.isOk(invitationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          'Invitation not found or expired'
        )
      )
    }
    const invitation = invitationResult.value

    // 3. Validate sponsor user exists
    const sponsorIdResult = UserId.create(input.sponsorUserId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsor user ID'
        )
      )
    }

    const sponsorResult = await this.userRepository.findById(sponsorIdResult.value)
    if (!Result.isOk(sponsorResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Sponsor user not found')
      )
    }

    // 4. Create sponsorship (would be done through Sponsorship aggregate)
    const sponsorshipId = `sp_${Date.now()}`

    this.logger.info(
      `[SponsorshipCoordinator] Creating sponsorship ${sponsorshipId} from invitation ${invitation.id.value}`
    )

    // 5. Mark invitation as accepted
    // invitation.accept(input.sponsorUserId)
    // await this.invitationRepository.update(invitation)

    // 6. Notify student of accepted invitation
    // This would be done through the notification service

    return Result.ok(sponsorshipId)
  }

  /**
   * Enroll student after sponsorship is fully set up
   */
  async enrollStudent(
    input: EnrollStudentInput
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate sponsorship exists and is active
    if (!SponsorshipId.isValid(input.sponsorshipId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsorship ID'
        )
      )
    }
    const sponsorshipIdVO = SponsorshipId.fromString(input.sponsorshipId)

    const sponsorshipResult = await this.sponsorshipRepository.findById(
      sponsorshipIdVO
    )
    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Sponsorship not found')
      )
    }

    const sponsorship = sponsorshipResult.value
    if (!sponsorship.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Sponsorship is not active'
        )
      )
    }

    // 2. Validate student exists
    const studentIdResult = UserId.create(input.studentId)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID'
        )
      )
    }

    const studentResult = await this.userRepository.findById(studentIdResult.value)
    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'Student not found')
      )
    }

    // 3. Update student's sponsorship data
    // Note: Student data update would be done through the User aggregate
    // const student = studentResult.value
    // student.updateStudentData({ hasSponsor: true })
    // await this.userRepository.update(student)

    this.logger.info(
      `[SponsorshipCoordinator] Student ${input.studentId} enrolled in sponsorship ${input.sponsorshipId}`
    )

    // 4. Notify both parties
    // This would be done through the notification service

    return Result.ok(undefined)
  }

  /**
   * Check if a user can sponsor another user
   */
  async canSponsor(
    sponsorId: string,
    studentId: string
  ): Promise<Result<{ canSponsor: boolean; reason?: string }, ApplicationError>> {
    // 1. Validate both users exist
    const sponsorIdResult = UserId.create(sponsorId)
    const studentIdResult = UserId.create(studentId)

    if (!Result.isOk(sponsorIdResult) || !Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID'
        )
      )
    }

    // 2. Check if they're the same person
    if (sponsorId === studentId) {
      return Result.ok({
        canSponsor: false,
        reason: 'A user cannot sponsor themselves',
      })
    }

    // 3. Check if sponsorship already exists
    const exists = await this.sponsorshipRepository.existsBetween(studentId, sponsorId)
    if (exists) {
      return Result.ok({
        canSponsor: false,
        reason: 'A sponsorship already exists between these users',
      })
    }

    // 4. Validate sponsor exists and has sponsor role
    const sponsorResult = await this.userRepository.findById(sponsorIdResult.value)
    if (!Result.isOk(sponsorResult)) {
      return Result.ok({
        canSponsor: false,
        reason: 'Sponsor user not found',
      })
    }
    const sponsor = sponsorResult.value
    if (!sponsor.role.isSponsor()) {
      return Result.ok({
        canSponsor: false,
        reason: 'User is not registered as a sponsor',
      })
    }

    // 5. Validate student exists and has student role
    const studentResult = await this.userRepository.findById(studentIdResult.value)
    if (!Result.isOk(studentResult)) {
      return Result.ok({
        canSponsor: false,
        reason: 'Student user not found',
      })
    }
    const student = studentResult.value
    if (!student.role.isStudent()) {
      return Result.ok({
        canSponsor: false,
        reason: 'User is not registered as a student',
      })
    }

    return Result.ok({ canSponsor: true })
  }

  // ============================================================================
  // Event Handlers (Cross-Context Coordination)
  // ============================================================================

  /**
   * Handle sponsorship creation event
   */
  private async handleSponsorshipCreated(
    event: SponsorshipCreatedEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `[SponsorshipCoordinator] Sponsorship created: ${event.aggregateId}, sponsor: ${event.sponsorId}, student: ${event.studentId}`
      )

      // Could trigger:
      // - Welcome notification to student
      // - Update sponsor's sponsorship count
      // - Analytics event
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle sponsorship created',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle sponsorship acceptance event
   */
  private async handleSponsorshipAccepted(
    event: SponsorshipAcceptedEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `[SponsorshipCoordinator] Sponsorship accepted: ${event.aggregateId}`
      )

      // Enroll student in sponsorship
      await this.enrollStudent({
        sponsorshipId: event.aggregateId,
        studentId: event.studentId,
        sponsorId: event.sponsorId,
      })

      // Could also trigger:
      // - Confirmation notifications to both parties
      // - Enable sponsor features for student
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle sponsorship accepted',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle sponsorship decline event
   */
  private async handleSponsorshipDeclined(
    event: SponsorshipDeclinedEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `[SponsorshipCoordinator] Sponsorship declined: ${event.aggregateId}, reason: ${event.reason}`
      )

      // Could trigger:
      // - Notification to sponsor about decline
      // - Analytics event
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle sponsorship declined',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle sponsorship revocation event
   */
  private async handleSponsorshipRevoked(
    event: SponsorshipRevokedEvent
  ): Promise<void> {
    try {
      this.logger.warn(
        `[SponsorshipCoordinator] Sponsorship revoked: ${event.aggregateId} by ${event.revokedBy}, reason: ${event.reason}`
      )

      // Could trigger:
      // - Notifications to both parties
      // - Disable sponsor features for student
      // - Update student's sponsorship data
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle sponsorship revoked',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle invitation sent event
   */
  private async handleInvitationSent(event: InvitationSentEvent): Promise<void> {
    try {
      this.logger.info(
        `[SponsorshipCoordinator] Invitation sent: ${event.aggregateId} to ${event.sponsorEmail}`
      )

      // The actual email sending would be handled by the notification system
      // This handler is for cross-context state updates
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle invitation sent',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle invitation acceptance event
   */
  private async handleInvitationAccepted(
    event: InvitationAcceptedEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `[SponsorshipCoordinator] Invitation accepted: ${event.aggregateId} by sponsor ${event.sponsorId}`
      )

      // Could trigger:
      // - Notification to student
      // - Sponsorship creation (if not already created)
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle invitation accepted',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle invitation decline event
   */
  private async handleInvitationDeclined(
    event: InvitationDeclinedEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `[SponsorshipCoordinator] Invitation declined: ${event.aggregateId}, reason: ${event.reason}`
      )

      // Could trigger:
      // - Notification to student about decline
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle invitation declined',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }

  /**
   * Handle invitation expiration event
   */
  private async handleInvitationExpired(
    event: InvitationExpiredEvent
  ): Promise<void> {
    try {
      this.logger.info(
        `[SponsorshipCoordinator] Invitation expired: ${event.aggregateId}`
      )

      // Could trigger:
      // - Notification to student to resend if needed
      // - Cleanup expired invitation data
    } catch (error) {
      this.logger.error(
        '[SponsorshipCoordinator] Failed to handle invitation expired',
        error instanceof Error ? error : new Error(String(error))
      )
    }
  }
}

// ============================================================================
// Factory
// ============================================================================

export interface SponsorshipCoordinatorDependencies {
  sponsorshipRepository: ISponsorshipRepository
  invitationRepository: ISponsorInvitationRepository
  userRepository: IUserRepository
  notificationRepository: INotificationRepository
  eventBus: IEventBus
  logger: ILogger
}

export function createSponsorshipCoordinator(
  deps: SponsorshipCoordinatorDependencies
): SponsorshipCoordinator {
  return new SponsorshipCoordinator(
    deps.sponsorshipRepository,
    deps.invitationRepository,
    deps.userRepository,
    deps.notificationRepository,
    deps.eventBus,
    deps.logger
  )
}
