/**
 * Get Transaction By Reference Query
 *
 * Retrieves a transaction by its payment reference.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { TransactionDTO } from '../dto'
import { mapTransactionToDTO } from './transaction-mappers'

/**
 * Query to get transaction by reference
 */
export class GetTransactionByReferenceQuery extends BaseQuery<TransactionDTO> {
  readonly queryType = 'transaction.getByReference'

  constructor(
    readonly reference: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetTransactionByReferenceQuery
 */
export class GetTransactionByReferenceHandler
  implements IQueryHandler<GetTransactionByReferenceQuery, TransactionDTO>
{
  readonly handlesQuery = 'transaction.getByReference'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    query: GetTransactionByReferenceQuery
  ): Promise<Result<TransactionDTO, ApplicationError>> {
    const transactionResult = await this.repository.findByReference(query.reference)
    if (!Result.isOk(transactionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Transaction not found with reference: ${query.reference}`
        )
      )
    }

    return Result.ok(mapTransactionToDTO(transactionResult.value))
  }
}
