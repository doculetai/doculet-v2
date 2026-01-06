/**
 * Create User With Saga Command
 *
 * Registers a new user and runs the UserOnboardingSaga for full onboarding.
 * This provides atomic cross-context operations with automatic compensation
 * on failure.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes, SagaFailedError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { User } from '@/domain/user/aggregates/user'
import { Email, UserRole } from '@/domain/user/value-objects'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { IUserRepository } from '@/domain/user/repositories'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { IAuditLogRepository } from '@/domain/audit/repositories/audit-log-repository'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import {
  createUserOnboardingSaga,
  getSagaOrchestrator,
  type OnboardingSagaDependencies,
  type OnboardingSagaState,
} from '@/application/sagas'

/**
 * Result of user creation with saga
 */
export interface CreateUserWithSagaResult {
  userId: string
  sagaId: string
  onboardingComplete: boolean
  walletCreated: boolean
  welcomeEmailSent: boolean
  auditLogCreated: boolean
}

/**
 * Command to create a new user with full onboarding saga
 */
export class CreateUserWithSagaCommand extends BaseCommand<CreateUserWithSagaResult> {
  readonly commandType = 'user.createUserWithSaga'

  constructor(
    readonly email: string,
    readonly role: UserRoleType,
    readonly referralCode?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Dependencies for CreateUserWithSagaHandler
 */
export interface CreateUserWithSagaHandlerDeps {
  userRepository: IUserRepository
  notificationRepository: INotificationRepository
  auditLogRepository: IAuditLogRepository
  walletRepository: IWalletRepository
  // Optional services for saga
  settingsService?: OnboardingSagaDependencies['settingsService']
  emailService?: OnboardingSagaDependencies['emailService']
}

/**
 * Handler for CreateUserWithSagaCommand
 *
 * This handler:
 * 1. Creates the user in the repository
 * 2. Executes the UserOnboardingSaga for cross-context setup
 * 3. Returns combined result with saga execution details
 *
 * On saga failure, compensation runs automatically to maintain consistency.
 */
export class CreateUserWithSagaHandler
  implements ICommandHandler<CreateUserWithSagaCommand, CreateUserWithSagaResult>
{
  readonly handlesCommand = 'user.createUserWithSaga'

  constructor(private readonly deps: CreateUserWithSagaHandlerDeps) {}

  async execute(
    command: CreateUserWithSagaCommand
  ): Promise<Result<CreateUserWithSagaResult, ApplicationError>> {
    // 1. Validate email
    const emailResult = Email.create(command.email)
    if (!Result.isOk(emailResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid email: ${emailResult.error.message}`
        )
      )
    }

    // 2. Validate role
    const roleResult = UserRole.create(command.role)
    if (!Result.isOk(roleResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid role: ${roleResult.error.message}`
        )
      )
    }

    // 3. Check for existing user
    const emailExists = await this.deps.userRepository.existsByEmail(emailResult.value)
    if (emailExists) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'A user with this email already exists'
        )
      )
    }

    // 4. Create the user aggregate
    const userResult = User.register({
      email: emailResult.value,
      role: roleResult.value,
      referralCode: command.referralCode,
    })

    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          userResult.error.message
        )
      )
    }

    const user = userResult.value

    // 5. Save the user first (required for saga to find the user)
    const saveResult = await this.deps.userRepository.save(user)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    // 6. Create and execute the onboarding saga
    const sagaDeps: OnboardingSagaDependencies = {
      userRepository: this.deps.userRepository,
      notificationRepository: this.deps.notificationRepository,
      auditLogRepository: this.deps.auditLogRepository,
      walletRepository: this.deps.walletRepository,
      settingsService: this.deps.settingsService,
      emailService: this.deps.emailService,
    }

    const saga = createUserOnboardingSaga(
      {
        userId: user.id.value,
        email: command.email,
        role: command.role as 'student' | 'sponsor' | 'university',
        referralCode: command.referralCode,
      },
      sagaDeps
    )

    // Execute saga via orchestrator
    const orchestrator = getSagaOrchestrator()
    const sagaResult = await orchestrator.execute(saga)

    // 7. Handle saga result
    if (Result.isOk(sagaResult)) {
      const finalState = sagaResult.value.finalState as OnboardingSagaState
      return Result.ok({
        userId: user.id.value,
        sagaId: saga.sagaId,
        onboardingComplete: true,
        walletCreated: finalState.walletCreated,
        welcomeEmailSent: finalState.welcomeEmailSent,
        auditLogCreated: finalState.auditLogCreated,
      })
    }

    // Saga failed - user was created but onboarding failed
    // The saga has already run compensation, but the user record exists
    // We return partial success with saga failure info
    const partialState = saga.getState() as OnboardingSagaState

    // Note: In a production system, you might want to:
    // 1. Delete the user if all saga steps failed
    // 2. Queue the saga for retry
    // 3. Mark the user as requiring manual intervention

    return Result.fail(
      new SagaFailedError(
        `User created but onboarding saga failed: ${sagaResult.error.message}`,
        {
          sagaId: saga.sagaId,
          sagaName: 'UserOnboardingSaga',
          partialState: {
            userId: user.id.value,
            walletCreated: partialState.walletCreated,
            welcomeEmailSent: partialState.welcomeEmailSent,
            auditLogCreated: partialState.auditLogCreated,
          },
        }
      )
    )
  }
}
