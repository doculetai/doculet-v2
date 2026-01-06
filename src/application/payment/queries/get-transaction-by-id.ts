/**
 * Get Transaction By ID Query
 *
 * Retrieves a transaction by its ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TransactionId } from '@/domain/payment/value-objects/transaction-id'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { TransactionDTO } from '../dto'
import { mapTransactionToDTO } from './transaction-mappers'

/**
 * Query to get transaction by ID
 */
export class GetTransactionByIdQuery extends BaseQuery<TransactionDTO> {
  readonly queryType = 'transaction.getById'

  constructor(
    readonly transactionId: string,
    readonly userId?: string, // For authorization (optional for admin)
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetTransactionByIdQuery
 */
export class GetTransactionByIdHandler
  implements IQueryHandler<GetTransactionByIdQuery, TransactionDTO>
{
  readonly handlesQuery = 'transaction.getById'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    query: GetTransactionByIdQuery
  ): Promise<Result<TransactionDTO, ApplicationError>> {
    // 1. Validate transaction ID
    const transactionIdResult = TransactionId.create(query.transactionId)
    if (!Result.isOk(transactionIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid transaction ID format'
        )
      )
    }

    const transactionId = transactionIdResult.value

    // 2. Load transaction
    const transactionResult = await this.repository.findById(transactionId)
    if (!Result.isOk(transactionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Transaction not found: ${query.transactionId}`
        )
      )
    }

    const transaction = transactionResult.value

    // 3. Authorization check (if userId provided)
    if (query.userId && transaction.userId.value !== query.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to view this transaction'
        )
      )
    }

    return Result.ok(mapTransactionToDTO(transaction))
  }
}
