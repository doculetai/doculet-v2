/**
 * Deactivate Credit Package Command
 *
 * Deactivates a credit package, making it unavailable for purchase.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { CreditPackageId } from '@/domain/payment/value-objects/credit-package-id'
import type { ICreditPackageRepository } from '@/domain/payment/repositories/credit-package-repository'

/**
 * Command to deactivate a credit package
 */
export class DeactivateCreditPackageCommand extends BaseCommand<void> {
  readonly commandType = 'creditPackage.deactivate'

  constructor(
    readonly packageId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DeactivateCreditPackageCommand
 */
export class DeactivateCreditPackageHandler
  implements ICommandHandler<DeactivateCreditPackageCommand, void>
{
  readonly handlesCommand = 'creditPackage.deactivate'

  constructor(private readonly repository: ICreditPackageRepository) {}

  async execute(
    command: DeactivateCreditPackageCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate package ID
    const packageIdResult = CreditPackageId.create(command.packageId)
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
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Credit package not found: ${command.packageId}`
        )
      )
    }

    const creditPackage = packageResult.value

    // 3. Deactivate credit package (domain operation)
    const deactivateResult = creditPackage.deactivate()
    if (!Result.isOk(deactivateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot deactivate credit package: ${deactivateResult.error.message}`
        )
      )
    }

    // 4. Save changes
    const updateResult = await this.repository.update(creditPackage)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update credit package: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}

