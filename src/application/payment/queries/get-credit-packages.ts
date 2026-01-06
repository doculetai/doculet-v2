/**
 * Get Credit Packages Query
 *
 * Retrieves all available credit packages (optionally filtered by active status).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ICreditPackageRepository } from '@/domain/payment/repositories/credit-package-repository'
import type { CreditPackageDTO } from '../dto'
import { mapCreditPackageToDTO } from './credit-package-mappers'

/**
 * Query to get credit packages
 */
export class GetCreditPackagesQuery extends BaseQuery<CreditPackageDTO[]> {
  readonly queryType = 'creditPackage.getAll'

  constructor(
    readonly activeOnly: boolean = true,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetCreditPackagesQuery
 */
export class GetCreditPackagesHandler
  implements IQueryHandler<GetCreditPackagesQuery, CreditPackageDTO[]>
{
  readonly handlesQuery = 'creditPackage.getAll'

  constructor(private readonly repository: ICreditPackageRepository) {}

  async execute(
    query: GetCreditPackagesQuery
  ): Promise<Result<CreditPackageDTO[], ApplicationError>> {
    // 1. Load credit packages
    const packagesResult = query.activeOnly
      ? await this.repository.findAllActive()
      : await this.repository.findAll()

    if (!Result.isOk(packagesResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to load credit packages: ${packagesResult.error.message}`
        )
      )
    }

    const packages = packagesResult.value

    // 2. Map to DTOs
    const dtos = packages.map(mapCreditPackageToDTO)

    return Result.ok(dtos)
  }
}

