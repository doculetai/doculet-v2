/**
 * Invitation Expiration Policy
 *
 * Determines invitation expiration rules based on invitation type,
 * recipient status, and various business conditions. Invitations can
 * have different expiration behaviors based on context.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Invitation type
 */
export type InvitationType =
  | 'sponsorship'           // Sponsor inviting student
  | 'student_request'       // Student requesting sponsor
  | 'attestation'           // Request for document attestation
  | 'organization_member'   // Organization inviting member
  | 'referral'             // User referring another user

/**
 * Invitation priority
 */
export type InvitationPriority = 'normal' | 'high' | 'urgent'

/**
 * Input context for invitation expiration evaluation
 */
export interface InvitationExpirationContext {
  /** Type of invitation */
  invitationType: InvitationType
  /** Date invitation was sent */
  sentAt: Date
  /** Invitation priority */
  priority: InvitationPriority
  /** Whether recipient has viewed the invitation */
  hasBeenViewed: boolean
  /** Date first viewed (if viewed) */
  firstViewedAt?: Date
  /** Number of reminder emails sent */
  remindersSent: number
  /** Whether recipient has an account */
  recipientHasAccount: boolean
  /** Recipient's account status (if has account) */
  recipientAccountStatus?: 'active' | 'suspended' | 'pending' | 'deactivated'
  /** Sender's subscription tier */
  senderSubscriptionTier: 'free' | 'basic' | 'pro' | 'enterprise'
  /** Whether this is a re-invitation */
  isReinvitation: boolean
  /** Number of previous invitations to same recipient */
  previousInvitationCount: number
  /** Current date (for testing) */
  currentDate?: Date
  /** Custom expiration override (admin set) */
  customExpirationDays?: number
  /** Whether there's a deadline (e.g., application deadline) */
  hasExternalDeadline: boolean
  /** External deadline date */
  externalDeadline?: Date
}

/**
 * Result of invitation expiration evaluation
 */
export interface InvitationExpirationResult {
  /** Calculated expiration date */
  expirationDate: Date
  /** Days until expiration */
  daysUntilExpiration: number
  /** Whether invitation has expired */
  isExpired: boolean
  /** Whether expiration can be extended */
  canExtend: boolean
  /** Maximum extension days allowed */
  maxExtensionDays: number
  /** Whether reminder should be sent */
  shouldSendReminder: boolean
  /** Next reminder date (if applicable) */
  nextReminderDate?: Date
  /** Grace period end (after expiration) */
  gracePeriodEnd?: Date
  /** Human-readable explanation */
  reason: string
  /** Expiration policy applied */
  policyApplied: string
  /** Warning threshold date */
  warningDate: Date
  /** Recommended actions */
  recommendations: string[]
}

/**
 * Base expiration rules by invitation type (in days)
 */
const BASE_EXPIRATION_DAYS: Record<InvitationType, number> = {
  sponsorship: 14,
  student_request: 7,
  attestation: 3,
  organization_member: 30,
  referral: 30,
}

/**
 * Priority multipliers
 */
const PRIORITY_MULTIPLIERS: Record<InvitationPriority, number> = {
  normal: 1.0,
  high: 0.75,
  urgent: 0.5,
}

/**
 * Subscription tier bonuses (additional days)
 */
const TIER_EXTENSION_DAYS: Record<string, number> = {
  free: 0,
  basic: 3,
  pro: 7,
  enterprise: 14,
}

/**
 * Grace period after expiration (in days)
 */
const GRACE_PERIOD_DAYS = 2

/**
 * Reminder schedule (days before expiration)
 */
const REMINDER_SCHEDULE = [7, 3, 1]

/**
 * Maximum reminders per invitation
 */
const MAX_REMINDERS = 3

/**
 * Policy for determining invitation expiration
 */
export class InvitationExpirationPolicy {
  /**
   * Evaluate invitation expiration
   */
  static evaluate(context: InvitationExpirationContext): Result<InvitationExpirationResult, ValidationError> {
    const currentDate = context.currentDate ?? new Date()

    // Calculate base expiration days
    let expirationDays = this.calculateExpirationDays(context)

    // Apply custom override if set
    if (context.customExpirationDays !== undefined) {
      expirationDays = context.customExpirationDays
    }

    // Adjust for external deadline
    if (context.hasExternalDeadline && context.externalDeadline) {
      const daysToDeadline = Math.floor(
        (context.externalDeadline.getTime() - context.sentAt.getTime()) / (1000 * 60 * 60 * 24)
      )
      // Don't extend past external deadline, but allow at least 3 days
      expirationDays = Math.max(3, Math.min(expirationDays, daysToDeadline - 1))
    }

    // Calculate dates
    const expirationDate = new Date(context.sentAt)
    expirationDate.setDate(expirationDate.getDate() + expirationDays)

    const warningDate = new Date(expirationDate)
    warningDate.setDate(warningDate.getDate() - 3)

    const gracePeriodEnd = new Date(expirationDate)
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + GRACE_PERIOD_DAYS)

    // Calculate days until expiration
    const daysUntilExpiration = Math.floor(
      (expirationDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
    )

    const isExpired = currentDate > expirationDate
    const isInGracePeriod = isExpired && currentDate <= gracePeriodEnd

    // Determine extension eligibility
    const { canExtend, maxExtensionDays } = this.determineExtensionEligibility(context, isExpired)

    // Determine reminder status
    const { shouldSendReminder, nextReminderDate } = this.determineReminderStatus(
      context,
      daysUntilExpiration,
      isExpired
    )

    // Generate policy explanation
    const policyApplied = this.determinePolicyApplied(context, expirationDays)

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      context,
      daysUntilExpiration,
      isExpired,
      isInGracePeriod
    )

    const reason = this.generateReason(
      context,
      expirationDate,
      daysUntilExpiration,
      isExpired,
      isInGracePeriod
    )

    return Result.ok({
      expirationDate,
      daysUntilExpiration: Math.max(0, daysUntilExpiration),
      isExpired,
      canExtend,
      maxExtensionDays,
      shouldSendReminder,
      nextReminderDate,
      gracePeriodEnd: isExpired ? gracePeriodEnd : undefined,
      reason,
      policyApplied,
      warningDate,
      recommendations,
    })
  }

  /**
   * Calculate expiration days based on context
   */
  private static calculateExpirationDays(context: InvitationExpirationContext): number {
    let days = BASE_EXPIRATION_DAYS[context.invitationType]

    // Apply priority multiplier
    days = Math.ceil(days * PRIORITY_MULTIPLIERS[context.priority])

    // Apply tier bonus
    days += TIER_EXTENSION_DAYS[context.senderSubscriptionTier] ?? 0

    // Reduce for re-invitations
    if (context.isReinvitation) {
      days = Math.ceil(days * 0.75)
    }

    // Further reduce for multiple previous invitations
    if (context.previousInvitationCount >= 3) {
      days = Math.ceil(days * 0.5)
    }

    // Minimum expiration is 2 days
    return Math.max(2, days)
  }

  /**
   * Determine extension eligibility
   */
  private static determineExtensionEligibility(
    context: InvitationExpirationContext,
    isExpired: boolean
  ): { canExtend: boolean; maxExtensionDays: number } {
    // Cannot extend if already expired beyond grace period
    if (isExpired) {
      return { canExtend: false, maxExtensionDays: 0 }
    }

    // Cannot extend if too many previous invitations
    if (context.previousInvitationCount >= 5) {
      return { canExtend: false, maxExtensionDays: 0 }
    }

    // Extension limits based on tier
    const maxExtensionDays = TIER_EXTENSION_DAYS[context.senderSubscriptionTier] ?? 0 + 7

    // Cannot extend if custom expiration set (admin override)
    if (context.customExpirationDays !== undefined) {
      return { canExtend: false, maxExtensionDays: 0 }
    }

    return { canExtend: maxExtensionDays > 0, maxExtensionDays }
  }

  /**
   * Determine reminder status
   */
  private static determineReminderStatus(
    context: InvitationExpirationContext,
    daysUntilExpiration: number,
    isExpired: boolean
  ): { shouldSendReminder: boolean; nextReminderDate?: Date } {
    if (isExpired || context.remindersSent >= MAX_REMINDERS) {
      return { shouldSendReminder: false }
    }

    // Find next reminder threshold
    const nextReminderDays = REMINDER_SCHEDULE.find(
      days => daysUntilExpiration <= days && context.remindersSent < REMINDER_SCHEDULE.indexOf(days) + 1
    )

    if (nextReminderDays !== undefined) {
      // Check if recipient has viewed - reduce reminders if viewed
      if (context.hasBeenViewed && context.remindersSent >= 1) {
        return { shouldSendReminder: false }
      }

      const nextReminderDate = new Date()
      return { shouldSendReminder: true, nextReminderDate }
    }

    // Calculate next reminder date
    const upcomingReminder = REMINDER_SCHEDULE.find(days => days < daysUntilExpiration)
    if (upcomingReminder !== undefined) {
      const nextDate = new Date(context.sentAt)
      nextDate.setDate(nextDate.getDate() + (BASE_EXPIRATION_DAYS[context.invitationType] - upcomingReminder))
      return { shouldSendReminder: false, nextReminderDate: nextDate }
    }

    return { shouldSendReminder: false }
  }

  /**
   * Determine policy applied
   */
  private static determinePolicyApplied(
    context: InvitationExpirationContext,
    _days: number
  ): string {
    const parts: string[] = []

    parts.push(`${context.invitationType} (${BASE_EXPIRATION_DAYS[context.invitationType]} base days)`)

    if (context.priority !== 'normal') {
      parts.push(`${context.priority} priority (${PRIORITY_MULTIPLIERS[context.priority]}x)`)
    }

    const tierBonus = TIER_EXTENSION_DAYS[context.senderSubscriptionTier]
    if (tierBonus !== undefined && tierBonus > 0) {
      parts.push(`+${tierBonus} ${context.senderSubscriptionTier} bonus`)
    }

    if (context.isReinvitation) {
      parts.push('re-invitation reduction')
    }

    return parts.join(', ')
  }

  /**
   * Generate recommendations
   */
  private static generateRecommendations(
    context: InvitationExpirationContext,
    daysUntilExpiration: number,
    isExpired: boolean,
    isInGracePeriod: boolean
  ): string[] {
    const recommendations: string[] = []

    if (isExpired && isInGracePeriod) {
      recommendations.push('Respond immediately - invitation is in grace period')
      recommendations.push('Contact sender to request re-invitation if needed')
    } else if (isExpired) {
      recommendations.push('Request a new invitation from the sender')
    } else if (daysUntilExpiration <= 1) {
      recommendations.push('Respond today to avoid expiration')
    } else if (daysUntilExpiration <= 3) {
      recommendations.push('Review and respond to the invitation soon')
    }

    if (!context.recipientHasAccount && !isExpired) {
      recommendations.push('Create an account to accept this invitation')
    }

    if (context.previousInvitationCount >= 2 && !isExpired) {
      recommendations.push('This is a reminder - please respond to avoid missing the deadline')
    }

    return recommendations.slice(0, 3)
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    _context: InvitationExpirationContext,
    expirationDate: Date,
    daysUntilExpiration: number,
    isExpired: boolean,
    isInGracePeriod: boolean
  ): string {
    if (isExpired && isInGracePeriod) {
      return `Invitation expired on ${expirationDate.toLocaleDateString()}. Grace period active until ${new Date(expirationDate.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000).toLocaleDateString()}.`
    }

    if (isExpired) {
      return `Invitation expired on ${expirationDate.toLocaleDateString()}. A new invitation is required.`
    }

    if (daysUntilExpiration <= 1) {
      return `Invitation expires ${daysUntilExpiration === 0 ? 'today' : 'tomorrow'}! Respond immediately.`
    }

    if (daysUntilExpiration <= 3) {
      return `Invitation expires in ${daysUntilExpiration} days (${expirationDate.toLocaleDateString()}). Please respond soon.`
    }

    return `Invitation expires on ${expirationDate.toLocaleDateString()} (${daysUntilExpiration} days from now).`
  }

  /**
   * Calculate optimal send time for new invitation
   */
  static calculateOptimalSendTime(
    invitationType: InvitationType,
    _recipientTimezone?: string
  ): { recommendedTime: Date; reason: string } {
    const now = new Date()

    // Default to sending during business hours (9 AM - 5 PM)
    const recommendedTime = new Date(now)
    const currentHour = recommendedTime.getHours()

    if (currentHour < 9) {
      recommendedTime.setHours(9, 0, 0, 0)
    } else if (currentHour >= 17) {
      recommendedTime.setDate(recommendedTime.getDate() + 1)
      recommendedTime.setHours(9, 0, 0, 0)
    }

    // Attestation invitations should be sent immediately
    if (invitationType === 'attestation') {
      return {
        recommendedTime: now,
        reason: 'Attestation requests should be sent immediately due to short deadlines',
      }
    }

    return {
      recommendedTime,
      reason: 'Sending during business hours increases response rate',
    }
  }

  /**
   * Get base expiration days
   */
  static getBaseExpirationDays(): typeof BASE_EXPIRATION_DAYS {
    return { ...BASE_EXPIRATION_DAYS }
  }

  /**
   * Get reminder schedule
   */
  static getReminderSchedule(): typeof REMINDER_SCHEDULE {
    return [...REMINDER_SCHEDULE]
  }
}
