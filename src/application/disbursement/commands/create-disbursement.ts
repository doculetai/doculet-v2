/**
 * Create Disbursement Command
 *
 * Creates a new disbursement from a sponsor to a student.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import { Disbursement } from '@/domain/sponsorship/aggregates/disbursement'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

export type DisbursementPurposeType =
  | 'tuition'
  | 'accommodation'
  | 'living_expenses'
  | 'books'
  | 'travel'
  | 'other'

export type DisbursementRecipientType = 'student' | 'university' | 'vendor'

/**
 * Command to create a new disbursement
 */
export class CreateDisbursementCommand extends BaseCommand<string> {
  readonly commandType = 'disbursement.create'

  constructor(
    readonly sponsorId: string,
    readonly recipientId: string,
    readonly amountKobo: number,
    readonly currency: string,
    readonly purpose: DisbursementPurposeType,
    readonly recipientType: DisbursementRecipientType,
    readonly createdBy: string,
    readonly sponsorshipId?: string,
    readonly purposeDescription?: string,
    readonly notes?: string,
    readonly scheduledFor?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateDisbursementCommand
 */
export class CreateDisbursementHandler
  implements ICommandHandler<CreateDisbursementCommand, string>
{
  readonly handlesCommand = 'disbursement.create'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository
  ) {}

  async execute(
    command: CreateDisbursementCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate IDs
    const sponsorIdResult = UserId.create(command.sponsorId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsor ID format'
        )
      )
    }

    const recipientIdResult = UserId.create(command.recipientId)
    if (!Result.isOk(recipientIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid recipient ID format'
        )
      )
    }

    // 2. Validate amount
    if (command.amountKobo <= 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Amount must be greater than zero'
        )
      )
    }

    // 3. Validate currency
    if (!command.currency || command.currency.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Currency is required'
        )
      )
    }

    // 4. Validate purpose
    const validPurposes: DisbursementPurposeType[] = [
      'tuition',
      'accommodation',
      'living_expenses',
      'books',
      'travel',
      'other',
    ]
    if (!validPurposes.includes(command.purpose)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid purpose. Must be one of: ${validPurposes.join(', ')}`
        )
      )
    }

    // 5. Validate recipient type
    const validRecipientTypes: DisbursementRecipientType[] = [
      'student',
      'university',
      'vendor',
    ]
    if (!validRecipientTypes.includes(command.recipientType)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid recipient type. Must be one of: ${validRecipientTypes.join(', ')}`
        )
      )
    }

    // 6. If sponsorshipId is provided, verify it exists and belongs to the sponsor
    if (command.sponsorshipId) {
      const sponsorshipId = SponsorshipId.fromString(command.sponsorshipId)
      const sponsorshipResult = await this.sponsorshipRepository.findById(
        sponsorshipId
      )
      if (!Result.isOk(sponsorshipResult) || !sponsorshipResult.value) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.HANDLER_NOT_FOUND,
            'Sponsorship not found'
          )
        )
      }

      const sponsorship = sponsorshipResult.value
      if (sponsorship.sponsorId.value !== command.sponsorId) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Sponsorship does not belong to this sponsor'
          )
        )
      }

      if (sponsorship.studentId.value !== command.recipientId) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Recipient does not match sponsorship student'
          )
        )
      }
    }

    // 7. Create disbursement aggregate
    const disbursementResult = Disbursement.create({
      sponsorId: sponsorIdResult.value,
      recipientId: recipientIdResult.value,
      amountKobo: command.amountKobo,
      currency: command.currency,
      purpose: command.purpose,
      recipientType: command.recipientType,
      sponsorshipId: command.sponsorshipId ? SponsorshipId.fromString(command.sponsorshipId) : undefined,
      purposeDescription: command.purposeDescription,
      notes: command.notes,
      scheduledFor: command.scheduledFor,
      requiresApproval: true,
    })

    if (!Result.isOk(disbursementResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          disbursementResult.error.message
        )
      )
    }

    const disbursement = disbursementResult.value

    // 8. Save disbursement
    const saveResult = await this.disbursementRepository.save(disbursement)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(disbursement.id.value)
  }
}

