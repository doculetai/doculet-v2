/**
 * Get Fraud Signals Query
 *
 * Retrieves fraud signals detected for a verification.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { FraudSignalDTO } from '../dto'
import { mapFraudSignalToDTO } from './mappers'

/**
 * Filter options for fraud signals
 */
export interface FraudSignalFilters {
  severity?: 'low' | 'medium' | 'high' | 'critical'
  signalType?: string
}

/**
 * Query to get fraud signals for a verification
 */
export class GetFraudSignalsQuery extends BaseQuery<FraudSignalDTO[]> {
  readonly queryType = 'verification.getFraudSignals'

  constructor(
    readonly verificationId: string,
    readonly filters?: FraudSignalFilters,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetFraudSignalsQuery
 */
export class GetFraudSignalsHandler
  implements IQueryHandler<GetFraudSignalsQuery, FraudSignalDTO[]>
{
  readonly handlesQuery = 'verification.getFraudSignals'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    query: GetFraudSignalsQuery
  ): Promise<Result<FraudSignalDTO[], ApplicationError>> {
    // 1. Validate verification ID
    const verificationIdResult = VerificationId.create(query.verificationId)
    if (!Result.isOk(verificationIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID format'
        )
      )
    }

    // 2. Find the verification
    const verification = await this.repository.findById(verificationIdResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Verification not found: ${query.verificationId}`
        )
      )
    }

    // 3. Get fraud signals from the verification
    let signals = verification.fraudSignals

    // 4. Apply filters if provided
    if (query.filters) {
      const filters = query.filters
      if (filters.severity) {
        signals = signals.filter(
          (s) => s.severity.value === filters.severity
        )
      }
      if (filters.signalType) {
        signals = signals.filter(
          (s) => s.signalType === filters.signalType
        )
      }
    }

    // 5. Map to DTOs and return (sorted by severity, critical first)
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
    const sortedSignals = [...signals].sort(
      (a, b) =>
        severityOrder[a.severity.value as keyof typeof severityOrder] -
        severityOrder[b.severity.value as keyof typeof severityOrder]
    )

    return Result.ok(sortedSignals.map(mapFraudSignalToDTO))
  }
}
