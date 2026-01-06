/**
 * Get Payment By Reference Query
 *
 * Retrieves a payment by its reference.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import type { IPaymentRepository } from '@/domain/payment/repositories/payment-repository'
import type { PaymentDTO } from '../dto/payment-dto'
import { mapPaymentToDTO } from '../dto/payment-dto'

/**
 * Query to get a payment by reference
 */
export class GetPaymentByReferenceQuery extends BaseQuery<PaymentDTO> {
  readonly queryType = 'payment.getByReference'

  constructor(
    readonly reference: string,
    readonly userId?: string, // For authorization check
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetPaymentByReferenceQuery
 */
export class GetPaymentByReferenceHandler
  implements IQueryHandler<GetPaymentByReferenceQuery, PaymentDTO>
{
  readonly handlesQuery = 'payment.getByReference'

  constructor(private readonly paymentRepository: IPaymentRepository) {}

  async execute(
    query: GetPaymentByReferenceQuery
  ): Promise<Result<PaymentDTO, ApplicationError>> {
    // 1. Validate reference
    const referenceResult = PaymentReference.create(query.reference)
    if (!Result.isOk(referenceResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid payment reference: ${referenceResult.error.message}`
        )
      )
    }
    const reference = referenceResult.value

    // 2. Load payment
    const paymentResult = await this.paymentRepository.findByReference(reference)
    if (!Result.isOk(paymentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Payment not found: ${query.reference}`
        )
      )
    }

    const payment = paymentResult.value

    // 3. Authorize access
    if (query.userId && payment.userId.value !== query.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this payment'
        )
      )
    }

    // 4. Map to DTO
    const dto = mapPaymentToDTO(payment)

    return Result.ok(dto)
  }
}

