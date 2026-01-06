/**
 * Create Credit Package Command
 *
 * Creates a new credit package for purchase.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { CreditPackage } from '@/domain/payment/aggregates/credit-package'
import type { ICreditPackageRepository } from '@/domain/payment/repositories/credit-package-repository'

/**
 * Result of creating a credit package
 */
export interface CreateCreditPackageResult {
  packageId: string
}

/**
 * Command to create a credit package
 */
export class CreateCreditPackageCommand extends BaseCommand<CreateCreditPackageResult> {
  readonly commandType = 'creditPackage.create'

  constructor(
    readonly name: string,
    readonly credits: number,
    readonly priceKobo: number,
    readonly features: string[],
    readonly createdBy: string,
    readonly bulkDiscountPercentage?: number,
    readonly promotionalPriceKobo?: number,
    readonly promotionalExpiresAt?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateCreditPackageCommand
 */
export class CreateCreditPackageHandler
  implements ICommandHandler<CreateCreditPackageCommand, CreateCreditPackageResult>
{
  readonly handlesCommand = 'creditPackage.create'

  constructor(private readonly repository: ICreditPackageRepository) {}

  async execute(
    command: CreateCreditPackageCommand
  ): Promise<Result<CreateCreditPackageResult, ApplicationError>> {
    // 1. Create credit package (domain operation)
    const packageResult = CreditPackage.create({
      name: command.name,
      credits: command.credits,
      priceKobo: command.priceKobo,
      features: command.features,
      bulkDiscountPercentage: command.bulkDiscountPercentage,
      promotionalPriceKobo: command.promotionalPriceKobo,
      promotionalExpiresAt: command.promotionalExpiresAt,
    })

    if (!Result.isOk(packageResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Failed to create credit package: ${packageResult.error.message}`
        )
      )
    }

    const creditPackage = packageResult.value

    // 2. Save credit package
    const saveResult = await this.repository.save(creditPackage)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save credit package: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok({
      packageId: creditPackage.id.value,
    })
  }
}

