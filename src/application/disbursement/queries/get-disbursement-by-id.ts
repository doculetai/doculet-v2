/**
 * Get Disbursement By ID Query
 *
 * Retrieves a single disbursement by its ID with authorization check.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'
import type { DisbursementData } from '@/domain/sponsorship/repositories/disbursement-repository'
import { DisbursementMapper } from '@/infrastructure/persistence/mappers/disbursement-mapper'

/**
 * Query to get a disbursement by ID
 */
export class GetDisbursementByIdQuery extends BaseQuery<DisbursementData> {
  readonly queryType = 'disbursement.getById'

  constructor(
    readonly disbursementId: string,
    readonly userId: string
  ) {
    super()
  }
}

/**
 * Handler for GetDisbursementByIdQuery
 */
export class GetDisbursementByIdHandler
  implements IQueryHandler<GetDisbursementByIdQuery, DisbursementData>
{
  readonly handlesQuery = 'disbursement.getById'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    query: GetDisbursementByIdQuery
  ): Promise<Result<DisbursementData, ApplicationError>> {
    // 1. Validate disbursement ID
    if (!DisbursementId.isValid(query.disbursementId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid disbursement ID format'
        )
      )
    }

    const disbursementId = DisbursementId.fromString(query.disbursementId)

    // 2. Load disbursement
    const disbursementResult = await this.disbursementRepository.findById(disbursementId)
    if (!Result.isOk(disbursementResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          'Disbursement not found'
        )
      )
    }

    const disbursement = disbursementResult.value

    // 3. Check authorization (user must be sponsor or recipient)
    if (
      disbursement.sponsorId.value !== query.userId &&
      disbursement.recipientId.value !== query.userId
    ) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this disbursement'
        )
      )
    }

    // 4. Convert aggregate to DTO for response
    const persistenceData = DisbursementMapper.toInsert(disbursement)
    const dto: DisbursementData = {
      id: persistenceData.id,
      sponsorId: persistenceData.sponsor_id,
      recipientId: persistenceData.recipient_id,
      sponsorshipId: persistenceData.sponsorship_id,
      amountKobo: persistenceData.amount_kobo,
      currency: persistenceData.currency,
      purpose: persistenceData.purpose,
      purposeDescription: persistenceData.purpose_description,
      recipientType: persistenceData.recipient_type,
      status: persistenceData.status as any,
      requiresApproval: persistenceData.requires_approval,
      approvedAt: persistenceData.approved_at,
      approvedBy: persistenceData.approved_by,
      rejectionReason: persistenceData.rejection_reason,
      paymentMethod: persistenceData.payment_method,
      paymentReference: persistenceData.payment_reference,
      transactionId: persistenceData.transaction_id,
      bankAccountId: persistenceData.bank_account_id,
      bankName: persistenceData.bank_name,
      accountNumberLast4: persistenceData.account_number_last4,
      scheduledFor: persistenceData.scheduled_for,
      processedAt: persistenceData.processed_at,
      completedAt: persistenceData.completed_at,
      failedAt: persistenceData.failed_at,
      failureReason: persistenceData.failure_reason,
      supportingDocuments: persistenceData.supporting_documents,
      notes: persistenceData.notes,
      version: disbursement.version,
      createdAt: disbursement.auditInfo.createdAt.toISOString(),
      updatedAt: disbursement.auditInfo.updatedAt.toISOString(),
      createdBy: disbursement.auditInfo.createdBy ?? null,
      updatedBy: disbursement.auditInfo.updatedBy ?? null,
    }

    return Result.ok(dto)
  }
}
