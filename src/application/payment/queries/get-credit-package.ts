/**
 * Get Credit Package Query
 *
 * Retrieves a single credit package by ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { CreditPackageId } from '@/domain/payment/value-objects/credit-package-id'
import type { ICreditPackageRepository } from '@/domain/payment/repositories/credit-package-repository'
import type { CreditPackageDTO } from '../dto'
import { mapCreditPackageToDTO } from './credit-package-mappers'

/**
 * Query to get a credit package
 */
export class GetCreditPackageQuery extends BaseQuery<CreditPackageDTO | null> {
  readonly queryType = 'creditPackage.getById'

  constructor(
    readonly packageId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetCreditPackageQuery
 */
export class GetCreditPackageHandler
  implements IQueryHandler<GetCreditPackageQuery, CreditPackageDTO | null>
{
  readonly handlesQuery = 'creditPackage.getById'

  constructor(private readonly repository: ICreditPackageRepository) {}

  async execute(
    query: GetCreditPackageQuery
  ): Promise<Result<CreditPackageDTO | null, ApplicationError>> {
    // 1. Validate package ID
    const packageIdResult = CreditPackageId.create(query.packageId)
    if (!Result.isOk(packageIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid package ID format'
        )
      )
    }
    const packageId = packageIdResult.value

    // 2. Load credit package
    const packageResult = await this.repository.findById(packageId)
    if (!Result.isOk(packageResult) || !packageResult.value) {
      return Result.ok(null)
    }

    const creditPackage = packageResult.value

    // 3. Map to DTO
    const dto = mapCreditPackageToDTO(creditPackage)

    return Result.ok(dto)
  }
}

