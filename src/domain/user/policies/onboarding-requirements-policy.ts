/**
 * Onboarding Requirements Policy
 *
 * Determines required onboarding steps based on user type/role.
 * Different user roles (student, sponsor, university) have different
 * onboarding requirements and workflows.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { UserRoleType } from '../value-objects/user-role'

/**
 * Onboarding step identifier for requirements policy
 * (Extended type with detailed steps - distinct from OnboardingStep in value-objects)
 */
export type PolicyOnboardingStep =
  | 'email_verification'
  | 'phone_verification'
  | 'profile_completion'
  | 'identity_verification'
  | 'bank_account_linking'
  | 'sponsorship_setup'
  | 'university_target_selection'
  | 'program_selection'
  | 'document_upload'
  | 'organization_verification'
  | 'api_key_setup'
  | 'kyc_submission'
  | 'terms_acceptance'
  | 'tutorial_completion'

/**
 * Step completion status
 */
export interface StepStatus {
  step: PolicyOnboardingStep
  completed: boolean
  completedAt?: Date
  skipped: boolean
  skippedAt?: Date
  skipReason?: string
}

/**
 * Input context for onboarding evaluation
 */
export interface OnboardingContext {
  /** User's role */
  userRole: UserRoleType
  /** Current step statuses */
  currentSteps: StepStatus[]
  /** Account creation date */
  accountCreatedAt: Date
  /** Whether user was referred */
  wasReferred: boolean
  /** Referrer's role (if referred) */
  referrerRole?: UserRoleType
  /** Whether user is from partner organization */
  isPartnerUser: boolean
  /** Partner organization ID */
  partnerOrganizationId?: string
  /** User's country */
  country: string
  /** Current date (for testing) */
  currentDate?: Date
  /** Whether this is a returning user */
  isReturningUser: boolean
  /** Previous account data (if returning) */
  previousAccountData?: {
    hadVerifiedIdentity: boolean
    hadLinkedBank: boolean
    previousRole: UserRoleType
  }
}

/**
 * Onboarding step definition
 */
export interface OnboardingStepDefinition {
  id: PolicyOnboardingStep
  name: string
  description: string
  category: 'security' | 'profile' | 'verification' | 'setup' | 'compliance'
  required: boolean
  skippable: boolean
  order: number
  estimatedMinutes: number
  prerequisites: PolicyOnboardingStep[]
  helpUrl?: string
}

/**
 * Result of onboarding evaluation
 */
export interface OnboardingRequirementsResult {
  /** All required steps for this user */
  requiredSteps: OnboardingStepDefinition[]
  /** Optional/recommended steps */
  optionalSteps: OnboardingStepDefinition[]
  /** Steps completed */
  completedSteps: PolicyOnboardingStep[]
  /** Current step to complete */
  currentStep: OnboardingStepDefinition | null
  /** Next steps after current */
  nextSteps: OnboardingStepDefinition[]
  /** Overall progress percentage */
  progressPercent: number
  /** Estimated remaining time in minutes */
  estimatedRemainingMinutes: number
  /** Whether onboarding is complete */
  isComplete: boolean
  /** Days remaining to complete (if deadline applies) */
  daysRemaining?: number
  /** Human-readable status */
  statusMessage: string
  /** Personalized recommendations */
  recommendations: string[]
}

/**
 * Step definitions by role
 */
const STEP_DEFINITIONS: Record<PolicyOnboardingStep, OnboardingStepDefinition> = {
  email_verification: {
    id: 'email_verification',
    name: 'Verify Email',
    description: 'Confirm your email address to secure your account',
    category: 'security',
    required: true,
    skippable: false,
    order: 1,
    estimatedMinutes: 2,
    prerequisites: [],
    helpUrl: '/help/email-verification',
  },
  phone_verification: {
    id: 'phone_verification',
    name: 'Verify Phone',
    description: 'Add and verify your phone number',
    category: 'security',
    required: false,
    skippable: true,
    order: 2,
    estimatedMinutes: 3,
    prerequisites: ['email_verification'],
  },
  profile_completion: {
    id: 'profile_completion',
    name: 'Complete Profile',
    description: 'Add your personal information',
    category: 'profile',
    required: true,
    skippable: false,
    order: 3,
    estimatedMinutes: 5,
    prerequisites: ['email_verification'],
    helpUrl: '/help/profile',
  },
  identity_verification: {
    id: 'identity_verification',
    name: 'Verify Identity',
    description: 'Verify your identity with BVN or NIN',
    category: 'verification',
    required: true,
    skippable: false,
    order: 4,
    estimatedMinutes: 5,
    prerequisites: ['profile_completion'],
    helpUrl: '/help/identity-verification',
  },
  bank_account_linking: {
    id: 'bank_account_linking',
    name: 'Link Bank Account',
    description: 'Connect your bank account for verifications',
    category: 'verification',
    required: false,
    skippable: true,
    order: 5,
    estimatedMinutes: 5,
    prerequisites: ['identity_verification'],
    helpUrl: '/help/bank-linking',
  },
  university_target_selection: {
    id: 'university_target_selection',
    name: 'Select Target University',
    description: 'Choose your target university for your application',
    category: 'setup',
    required: true,
    skippable: false,
    order: 6,
    estimatedMinutes: 3,
    prerequisites: ['profile_completion'],
  },
  program_selection: {
    id: 'program_selection',
    name: 'Select Program',
    description: 'Choose your intended program of study',
    category: 'setup',
    required: true,
    skippable: false,
    order: 7,
    estimatedMinutes: 3,
    prerequisites: ['university_target_selection'],
  },
  document_upload: {
    id: 'document_upload',
    name: 'Upload Documents',
    description: 'Upload required documents for verification',
    category: 'verification',
    required: false,
    skippable: true,
    order: 8,
    estimatedMinutes: 10,
    prerequisites: ['profile_completion'],
  },
  sponsorship_setup: {
    id: 'sponsorship_setup',
    name: 'Set Up Sponsorship',
    description: 'Add your sponsor information',
    category: 'setup',
    required: false,
    skippable: true,
    order: 9,
    estimatedMinutes: 5,
    prerequisites: ['profile_completion'],
  },
  kyc_submission: {
    id: 'kyc_submission',
    name: 'Submit KYC Documents',
    description: 'Submit Know Your Customer documentation',
    category: 'compliance',
    required: true,
    skippable: false,
    order: 4,
    estimatedMinutes: 10,
    prerequisites: ['profile_completion'],
    helpUrl: '/help/kyc',
  },
  organization_verification: {
    id: 'organization_verification',
    name: 'Verify Organization',
    description: 'Verify your organization credentials',
    category: 'verification',
    required: true,
    skippable: false,
    order: 5,
    estimatedMinutes: 15,
    prerequisites: ['kyc_submission'],
  },
  api_key_setup: {
    id: 'api_key_setup',
    name: 'Set Up API Access',
    description: 'Generate API keys for integration',
    category: 'setup',
    required: false,
    skippable: true,
    order: 6,
    estimatedMinutes: 5,
    prerequisites: ['organization_verification'],
  },
  terms_acceptance: {
    id: 'terms_acceptance',
    name: 'Accept Terms',
    description: 'Review and accept terms of service',
    category: 'compliance',
    required: true,
    skippable: false,
    order: 10,
    estimatedMinutes: 5,
    prerequisites: [],
  },
  tutorial_completion: {
    id: 'tutorial_completion',
    name: 'Complete Tutorial',
    description: 'Learn how to use the platform',
    category: 'setup',
    required: false,
    skippable: true,
    order: 11,
    estimatedMinutes: 5,
    prerequisites: ['terms_acceptance'],
  },
}

/**
 * Role-specific required steps
 */
const ROLE_REQUIRED_STEPS: Record<UserRoleType, PolicyOnboardingStep[]> = {
  student: [
    'email_verification',
    'profile_completion',
    'identity_verification',
    'university_target_selection',
    'program_selection',
    'terms_acceptance',
  ],
  sponsor: [
    'email_verification',
    'profile_completion',
    'identity_verification',
    'kyc_submission',
    'terms_acceptance',
  ],
  university: [
    'email_verification',
    'profile_completion',
    'organization_verification',
    'terms_acceptance',
  ],
  admin: [
    'email_verification',
    'profile_completion',
    'terms_acceptance',
  ],
}

/**
 * Role-specific optional steps
 */
const ROLE_OPTIONAL_STEPS: Record<UserRoleType, PolicyOnboardingStep[]> = {
  student: [
    'phone_verification',
    'bank_account_linking',
    'document_upload',
    'sponsorship_setup',
    'tutorial_completion',
  ],
  sponsor: [
    'phone_verification',
    'bank_account_linking',
    'tutorial_completion',
  ],
  university: [
    'phone_verification',
    'api_key_setup',
    'tutorial_completion',
  ],
  admin: [
    'phone_verification',
  ],
}

/**
 * Onboarding deadline in days (per role)
 */
const ONBOARDING_DEADLINES: Record<UserRoleType, number | null> = {
  student: 30,
  sponsor: 14,
  university: 7,
  admin: null,
}

/**
 * Policy for determining onboarding requirements
 */
export class OnboardingRequirementsPolicy {
  /**
   * Evaluate onboarding requirements for a user
   */
  static evaluate(context: OnboardingContext): Result<OnboardingRequirementsResult, ValidationError> {
    const currentDate = context.currentDate ?? new Date()

    // Get required and optional steps for role
    let requiredStepIds = [...ROLE_REQUIRED_STEPS[context.userRole]]
    let optionalStepIds = [...ROLE_OPTIONAL_STEPS[context.userRole]]

    // Adjust for partner users
    if (context.isPartnerUser) {
      // Partner users may skip some verification steps
      optionalStepIds = [...optionalStepIds, 'identity_verification']
      requiredStepIds = requiredStepIds.filter(s => s !== 'identity_verification')
    }

    // Adjust for returning users
    if (context.isReturningUser && context.previousAccountData) {
      if (context.previousAccountData.hadVerifiedIdentity) {
        // Can expedite identity verification
        optionalStepIds = [...optionalStepIds, 'identity_verification']
        requiredStepIds = requiredStepIds.filter(s => s !== 'identity_verification')
      }
    }

    // Build step definitions
    const requiredSteps = requiredStepIds
      .map(id => STEP_DEFINITIONS[id])
      .filter((s): s is OnboardingStepDefinition => s !== undefined)
      .sort((a, b) => a.order - b.order)

    const optionalSteps = optionalStepIds
      .map(id => STEP_DEFINITIONS[id])
      .filter((s): s is OnboardingStepDefinition => s !== undefined)
      .sort((a, b) => a.order - b.order)

    // Calculate completed steps
    const completedSteps = context.currentSteps
      .filter(s => s.completed)
      .map(s => s.step)

    // Determine current step
    const currentStep = this.determineCurrentStep(requiredSteps, completedSteps, context.currentSteps)

    // Determine next steps
    const nextSteps = requiredSteps
      .filter(s => !completedSteps.includes(s.id) && s.id !== currentStep?.id)
      .slice(0, 3)

    // Calculate progress
    const totalRequired = requiredSteps.length
    const completedRequired = requiredSteps.filter(s => completedSteps.includes(s.id)).length
    const progressPercent = totalRequired > 0
      ? Math.round((completedRequired / totalRequired) * 100)
      : 100

    // Calculate remaining time
    const remainingSteps = requiredSteps.filter(s => !completedSteps.includes(s.id))
    const estimatedRemainingMinutes = remainingSteps.reduce((sum, s) => sum + s.estimatedMinutes, 0)

    // Check deadline
    const deadline = ONBOARDING_DEADLINES[context.userRole]
    let daysRemaining: number | undefined
    if (deadline !== null) {
      const deadlineDate = new Date(context.accountCreatedAt)
      deadlineDate.setDate(deadlineDate.getDate() + deadline)
      daysRemaining = Math.max(0, Math.ceil((deadlineDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)))
    }

    const isComplete = progressPercent === 100

    // Generate status message and recommendations
    const statusMessage = this.generateStatusMessage(progressPercent, currentStep, daysRemaining)
    const recommendations = this.generateRecommendations(context, completedSteps, optionalSteps)

    return Result.ok({
      requiredSteps,
      optionalSteps,
      completedSteps,
      currentStep,
      nextSteps,
      progressPercent,
      estimatedRemainingMinutes,
      isComplete,
      daysRemaining,
      statusMessage,
      recommendations,
    })
  }

  /**
   * Determine the current step to complete
   */
  private static determineCurrentStep(
    requiredSteps: OnboardingStepDefinition[],
    completedSteps: PolicyOnboardingStep[],
    stepStatuses: StepStatus[]
  ): OnboardingStepDefinition | null {
    for (const step of requiredSteps) {
      if (completedSteps.includes(step.id)) continue

      // Check if skipped
      const status = stepStatuses.find(s => s.step === step.id)
      if (status?.skipped) continue

      // Check prerequisites
      const prereqsMet = step.prerequisites.every(p => completedSteps.includes(p))
      if (prereqsMet) {
        return step
      }
    }

    return null
  }

  /**
   * Generate status message
   */
  private static generateStatusMessage(
    progressPercent: number,
    currentStep: OnboardingStepDefinition | null,
    daysRemaining?: number
  ): string {
    if (progressPercent === 100) {
      return 'Onboarding complete! You have full access to all features.'
    }

    let message = `Onboarding ${progressPercent}% complete.`

    if (currentStep) {
      message += ` Next: ${currentStep.name}.`
    }

    if (daysRemaining !== undefined) {
      if (daysRemaining <= 3) {
        message += ` Only ${daysRemaining} day(s) remaining to complete onboarding!`
      } else if (daysRemaining <= 7) {
        message += ` ${daysRemaining} days remaining.`
      }
    }

    return message
  }

  /**
   * Generate recommendations
   */
  private static generateRecommendations(
    context: OnboardingContext,
    completedSteps: PolicyOnboardingStep[],
    optionalSteps: OnboardingStepDefinition[]
  ): string[] {
    const recommendations: string[] = []

    // Recommend bank linking for students
    if (
      context.userRole === 'student' &&
      !completedSteps.includes('bank_account_linking') &&
      completedSteps.includes('identity_verification')
    ) {
      recommendations.push('Link your bank account for faster verification approvals')
    }

    // Recommend phone verification
    if (!completedSteps.includes('phone_verification')) {
      recommendations.push('Verify your phone number for account recovery')
    }

    // Recommend tutorial for new users
    if (
      !completedSteps.includes('tutorial_completion') &&
      optionalSteps.some(s => s.id === 'tutorial_completion')
    ) {
      recommendations.push('Complete the tutorial to learn platform features')
    }

    // Recommend sponsorship setup for students
    if (
      context.userRole === 'student' &&
      !completedSteps.includes('sponsorship_setup')
    ) {
      recommendations.push('Set up your sponsor information to streamline verifications')
    }

    return recommendations.slice(0, 3)
  }

  /**
   * Check if a step can be skipped
   */
  static canSkipStep(
    step: PolicyOnboardingStep,
    userRole: UserRoleType
  ): { canSkip: boolean; reason: string } {
    const stepDef = STEP_DEFINITIONS[step]
    if (!stepDef) {
      return { canSkip: false, reason: 'Unknown step' }
    }

    const requiredForRole = ROLE_REQUIRED_STEPS[userRole].includes(step)

    if (requiredForRole && !stepDef.skippable) {
      return { canSkip: false, reason: `${stepDef.name} is required for ${userRole} accounts` }
    }

    if (stepDef.skippable) {
      return { canSkip: true, reason: `${stepDef.name} is optional and can be completed later` }
    }

    return { canSkip: false, reason: 'This step cannot be skipped' }
  }

  /**
   * Get step definition
   */
  static getStepDefinition(step: PolicyOnboardingStep): OnboardingStepDefinition | undefined {
    return STEP_DEFINITIONS[step]
  }

  /**
   * Get all step definitions
   */
  static getAllStepDefinitions(): typeof STEP_DEFINITIONS {
    return { ...STEP_DEFINITIONS }
  }

  /**
   * Get role requirements
   */
  static getRoleRequirements(role: UserRoleType): {
    required: PolicyOnboardingStep[]
    optional: PolicyOnboardingStep[]
    deadlineDays: number | null
  } {
    return {
      required: [...ROLE_REQUIRED_STEPS[role]],
      optional: [...ROLE_OPTIONAL_STEPS[role]],
      deadlineDays: ONBOARDING_DEADLINES[role],
    }
  }
}
