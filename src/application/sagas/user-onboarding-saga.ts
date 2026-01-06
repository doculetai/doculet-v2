/**
 * User Onboarding Saga
 *
 * Orchestrates the full user onboarding flow across multiple bounded contexts:
 * 1. Create user profile
 * 2. Send welcome email
 * 3. Initialize default settings
 * 4. Create audit log entry
 *
 * On failure, each step is compensated in reverse order.
 */

import { Result, DomainError } from '@/domain/shared/types'
import { Saga } from './saga-base'
import { sagaStep, noOpCompensation } from './saga-step'
import { SagaError, SagaErrorCodes } from './saga-errors'

// Helper to properly type saga errors for Result.fail
const fail = <T>(error: SagaError): Result<T, DomainError> => Result.fail(error as unknown as DomainError)

import type { IUserRepository } from '@/domain/user/repositories/user-repository'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * State tracked throughout the onboarding saga
 */
export interface OnboardingSagaState {
  // Input
  readonly userId: string
  readonly email: string
  readonly role: 'student' | 'sponsor' | 'university'
  readonly referralCode?: string

  // Step outputs (populated as steps complete)
  userProfileCreated: boolean
  profileId?: string
  welcomeEmailSent: boolean
  notificationId?: string
  settingsInitialized: boolean
  settingsId?: string
  auditLogCreated: boolean
  auditLogId?: string
  walletCreated: boolean
  walletId?: string

  // Error tracking
  error?: Error
}

/**
 * Input for starting the onboarding saga
 */
export interface OnboardingSagaInput {
  userId: string
  email: string
  role: 'student' | 'sponsor' | 'university'
  referralCode?: string
}

/**
 * Dependencies for the onboarding saga
 */
export interface OnboardingSagaDependencies {
  userRepository: IUserRepository
  notificationRepository: INotificationRepository
  auditLogRepository: IAuditLogRepository
  walletRepository: IWalletRepository
  // Service for creating settings
  settingsService?: {
    initializeDefaults(userId: string): Promise<Result<string, DomainError>>
    deleteSettings(userId: string): Promise<Result<void, DomainError>>
  }
  // Email service
  emailService?: {
    sendWelcomeEmail(userId: string, email: string): Promise<Result<string, DomainError>>
  }
}

/**
 * User Onboarding Saga
 *
 * Coordinates the multi-step user onboarding process ensuring
 * atomicity across bounded contexts.
 */
export class UserOnboardingSaga extends Saga<OnboardingSagaState> {
  readonly name = 'UserOnboardingSaga'

  constructor(
    input: OnboardingSagaInput,
    private readonly deps: OnboardingSagaDependencies
  ) {
    super({
      userId: input.userId,
      email: input.email,
      role: input.role,
      referralCode: input.referralCode,
      userProfileCreated: false,
      welcomeEmailSent: false,
      settingsInitialized: false,
      auditLogCreated: false,
      walletCreated: false,
    })
  }

  protected buildSteps() {
    return [
      this.createUserProfileStep(),
      this.createWalletStep(),
      this.initializeSettingsStep(),
      this.sendWelcomeEmailStep(),
      this.createAuditLogStep(),
    ]
  }

  /**
   * Step 1: Create or verify user profile
   */
  private createUserProfileStep() {
    return sagaStep<OnboardingSagaState>({
      name: 'CreateUserProfile',
      description: 'Verify user profile exists and is properly configured',

      execute: async (state, _context) => {
        this.log('info', 'Verifying user profile', 'CreateUserProfile')

        try {
          // Import UserId dynamically to avoid circular dependencies
          const { UserId } = await import('@/domain/user/value-objects')
          const userIdResult = UserId.create(state.userId)

          if (!Result.isOk(userIdResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Invalid user ID',
                { sagaName: this.name, stepName: 'CreateUserProfile' }
              )
            )
          }

          const userResult = await this.deps.userRepository.findById(userIdResult.value)

          if (!Result.isOk(userResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'User not found',
                { sagaName: this.name, stepName: 'CreateUserProfile' }
              )
            )
          }

          return Result.ok({
            ...state,
            userProfileCreated: true,
            profileId: state.userId,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Failed to verify user profile: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'CreateUserProfile' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        // Profile verification doesn't need compensation
        // We don't delete the user as part of onboarding rollback
        this.log('info', 'No compensation needed for profile verification', 'CreateUserProfile')
        return Result.ok({ ...state, userProfileCreated: false, profileId: undefined })
      },

      shouldSkipCompensation: (state) => !state.userProfileCreated,
    })
  }

  /**
   * Step 2: Create wallet for the user
   */
  private createWalletStep() {
    return sagaStep<OnboardingSagaState>({
      name: 'CreateWallet',
      description: 'Create payment wallet for user',

      execute: async (state, _context) => {
        this.log('info', 'Creating wallet for user', 'CreateWallet')

        try {
          // Check if wallet already exists
          const walletExists = await this.deps.walletRepository.existsByUserId(state.userId)

          if (walletExists) {
            this.log('info', 'Wallet already exists, skipping creation', 'CreateWallet')
            const walletResult = await this.deps.walletRepository.findByUserId(state.userId)

            if (Result.isOk(walletResult)) {
              return Result.ok({
                ...state,
                walletCreated: true,
                walletId: walletResult.value.id.value,
              })
            }
          }

          // Create new wallet
          const { Wallet } = await import('@/domain/payment/aggregates/wallet')
          const { UserId } = await import('@/domain/shared/value-objects/user-id')

          const userIdVO = UserId.fromTrusted(state.userId)
          const walletResult = Wallet.create({ userId: userIdVO })

          if (!Result.isOk(walletResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                `Failed to create wallet: ${walletResult.error.message}`,
                { sagaName: this.name, stepName: 'CreateWallet' }
              )
            )
          }

          const saveResult = await this.deps.walletRepository.save(walletResult.value)

          if (!Result.isOk(saveResult)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                'Failed to save wallet',
                { sagaName: this.name, stepName: 'CreateWallet' }
              )
            )
          }

          return Result.ok({
            ...state,
            walletCreated: true,
            walletId: walletResult.value.id.value,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Failed to create wallet: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'CreateWallet' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        if (!state.walletId) {
          return Result.ok(state)
        }

        // Wallets are not deleted during compensation as they may be needed for
        // other operations. Instead, we log and mark as not created in saga state.
        // Admin intervention may be needed to clean up orphaned wallets.
        this.log('info', 'Wallet compensation - marking as rollback needed', 'CreateWallet')

        return Result.ok({
          ...state,
          walletCreated: false,
          walletId: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.walletCreated,
    })
  }

  /**
   * Step 3: Initialize default settings
   */
  private initializeSettingsStep() {
    return sagaStep<OnboardingSagaState>({
      name: 'InitializeSettings',
      description: 'Initialize default user settings',

      execute: async (state, _context) => {
        this.log('info', 'Initializing default settings', 'InitializeSettings')

        if (!this.deps.settingsService) {
          // If no settings service, mark as done (no-op)
          this.log('info', 'No settings service provided, skipping', 'InitializeSettings')
          return Result.ok({
            ...state,
            settingsInitialized: true,
          })
        }

        try {
          const result = await this.deps.settingsService.initializeDefaults(state.userId)

          if (!Result.isOk(result)) {
            return fail(
              new SagaError(
                SagaErrorCodes.SAGA_STEP_FAILED,
                `Failed to initialize settings: ${result.error.message}`,
                { sagaName: this.name, stepName: 'InitializeSettings' }
              )
            )
          }

          return Result.ok({
            ...state,
            settingsInitialized: true,
            settingsId: result.value,
          })
        } catch (error) {
          return fail(
            new SagaError(
              SagaErrorCodes.SAGA_STEP_FAILED,
              `Failed to initialize settings: ${error instanceof Error ? error.message : String(error)}`,
              { sagaName: this.name, stepName: 'InitializeSettings' }
            )
          )
        }
      },

      compensate: async (state, _context) => {
        if (!this.deps.settingsService || !state.settingsId) {
          return Result.ok(state)
        }

        this.log('info', 'Deleting user settings', 'InitializeSettings')

        try {
          await this.deps.settingsService.deleteSettings(state.userId)
        } catch (error) {
          this.log('warn', `Settings deletion failed: ${error}`, 'InitializeSettings')
        }

        return Result.ok({
          ...state,
          settingsInitialized: false,
          settingsId: undefined,
        })
      },

      shouldSkipCompensation: (state) => !state.settingsInitialized,
    })
  }

  /**
   * Step 4: Send welcome email
   */
  private sendWelcomeEmailStep() {
    return sagaStep<OnboardingSagaState>({
      name: 'SendWelcomeEmail',
      description: 'Send welcome email notification',

      execute: async (state, _context) => {
        this.log('info', 'Sending welcome email', 'SendWelcomeEmail')

        if (!this.deps.emailService) {
          // If no email service, mark as done
          this.log('info', 'No email service provided, skipping', 'SendWelcomeEmail')
          return Result.ok({
            ...state,
            welcomeEmailSent: true,
          })
        }

        try {
          const result = await this.deps.emailService.sendWelcomeEmail(
            state.userId,
            state.email
          )

          if (!Result.isOk(result)) {
            // Email failure is non-critical, log but continue
            this.log('warn', `Welcome email failed: ${result.error.message}`, 'SendWelcomeEmail')
            return Result.ok({
              ...state,
              welcomeEmailSent: false,
            })
          }

          return Result.ok({
            ...state,
            welcomeEmailSent: true,
            notificationId: result.value,
          })
        } catch (error) {
          // Email failure is non-critical
          this.log('warn', `Welcome email failed: ${error}`, 'SendWelcomeEmail')
          return Result.ok({
            ...state,
            welcomeEmailSent: false,
          })
        }
      },

      // Email doesn't need compensation (can't unsend)
      compensate: noOpCompensation,

      shouldSkipCompensation: () => true, // Never compensate emails
    })
  }

  /**
   * Step 5: Create audit log entry
   */
  private createAuditLogStep() {
    return sagaStep<OnboardingSagaState>({
      name: 'CreateAuditLog',
      description: 'Create audit log entry for user registration',

      execute: async (state, context) => {
        this.log('info', 'Creating audit log entry', 'CreateAuditLog')

        try {
          const { AuditLog } = await import('@/domain/audit/aggregates/audit-log')
          const { AuditAction } = await import('@/domain/audit/value-objects/audit-action')
          const { ResourceType } = await import('@/domain/audit/value-objects/resource-type')
          const { AuditSeverity } = await import('@/domain/audit/value-objects/audit-severity')
          const { ActorInfo } = await import('@/domain/audit/value-objects/actor-info')

          const actionResult = AuditAction.create('user.registered')
          const severityResult = AuditSeverity.create('info')
          const resourceTypeResult = ResourceType.create('User')

          if (!Result.isOk(actionResult) || !Result.isOk(severityResult) || !Result.isOk(resourceTypeResult)) {
            this.log('warn', 'Failed to create audit log value objects', 'CreateAuditLog')
            return Result.ok({
              ...state,
              auditLogCreated: false,
            })
          }

          // Create actor info for the user
          const actorResult = ActorInfo.create({
            userId: state.userId,
            userRole: state.role,
          })

          const auditLogResult = AuditLog.create({
            action: actionResult.value,
            severity: severityResult.value,
            resourceType: resourceTypeResult.value,
            resourceId: state.userId,
            actor: Result.isOk(actorResult) ? actorResult.value : ActorInfo.system(),
            metadata: {
              role: state.role,
              referralCode: state.referralCode,
              sagaId: context.sagaId,
              correlationId: context.correlationId,
            },
          })

          if (!Result.isOk(auditLogResult)) {
            // Audit log failure is non-critical
            this.log('warn', `Audit log creation failed: ${auditLogResult.error.message}`, 'CreateAuditLog')
            return Result.ok({
              ...state,
              auditLogCreated: false,
            })
          }

          const saveResult = await this.deps.auditLogRepository.save(auditLogResult.value)

          if (!Result.isOk(saveResult)) {
            this.log('warn', 'Audit log save failed', 'CreateAuditLog')
            return Result.ok({
              ...state,
              auditLogCreated: false,
            })
          }

          return Result.ok({
            ...state,
            auditLogCreated: true,
            auditLogId: auditLogResult.value.id.value,
          })
        } catch (error) {
          // Audit log failure is non-critical
          this.log('warn', `Audit log failed: ${error}`, 'CreateAuditLog')
          return Result.ok({
            ...state,
            auditLogCreated: false,
          })
        }
      },

      // Audit logs are immutable - no compensation
      compensate: noOpCompensation,

      shouldSkipCompensation: () => true, // Audit logs can't be deleted
    })
  }
}

/**
 * Factory function to create a new UserOnboardingSaga
 */
export function createUserOnboardingSaga(
  input: OnboardingSagaInput,
  deps: OnboardingSagaDependencies
): UserOnboardingSaga {
  return new UserOnboardingSaga(input, deps)
}
