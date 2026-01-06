/**
 * Get Payment Preferences Query
 *
 * Retrieves a user's payment preferences.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { PaymentPreferencesService } from '@/infrastructure/services/payment-preferences-service'
import type { PaymentPreferencesDTO } from '../dto'

/**
 * Query to get payment preferences
 */
export class GetPaymentPreferencesQuery extends BaseQuery<PaymentPreferencesDTO> {
  readonly queryType = 'settings.getPaymentPreferences'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetPaymentPreferencesQuery
 */
export class GetPaymentPreferencesHandler
  implements IQueryHandler<GetPaymentPreferencesQuery, PaymentPreferencesDTO>
{
  readonly handlesQuery = 'settings.getPaymentPreferences'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly paymentPreferencesService: PaymentPreferencesService
  ) {}

  async execute(
    query: GetPaymentPreferencesQuery
  ): Promise<Result<PaymentPreferencesDTO, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(query.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 2. Verify user exists
    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found: ${query.userId}`
        )
      )
    }

    // 3. Get payment preferences from service
    const preferencesResult = await this.paymentPreferencesService.getPaymentPreferences(query.userId)
    if (!Result.isOk(preferencesResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          preferencesResult.error.message
        )
      )
    }

    // 4. Map to DTO
    const dto: PaymentPreferencesDTO = preferencesResult.value

    return Result.ok(dto)
  }
}

