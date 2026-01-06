/**
 * Check Verification Eligibility Query
 *
 * Determines if a user is eligible to perform a verification.
 * Checks free quota first, then available credits.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { VerificationEligibilityDTO } from '../dto/wallet-dto'

/**
 * Query to check verification eligibility
 */
export class CheckVerificationEligibilityQuery extends BaseQuery<VerificationEligibilityDTO> {
  readonly queryType = 'wallet.checkVerificationEligibility'

  constructor(
    readonly userId: string,
    readonly verificationCostKobo?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CheckVerificationEligibilityQuery
 */
export class CheckVerificationEligibilityHandler
  implements IQueryHandler<CheckVerificationEligibilityQuery, VerificationEligibilityDTO>
{
  readonly handlesQuery = 'wallet.checkVerificationEligibility'

  // Default verification cost in kobo (NGN 25.00)
  private readonly defaultVerificationCostKobo = 2500

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: CheckVerificationEligibilityQuery
  ): Promise<Result<VerificationEligibilityDTO, ApplicationError>> {
    const walletResult = await this.repository.findByUserId(query.userId)

    if (!Result.isOk(walletResult)) {
      // No wallet means not eligible
      return Result.ok({
        isEligible: false,
        reason: 'no_wallet',
        message: 'Please set up your wallet first',
        hasFreeQuota: false,
        freeVerificationsRemaining: 0,
        hasCredits: false,
        availableCreditsKobo: 0,
        verificationCostKobo: query.verificationCostKobo ?? this.defaultVerificationCostKobo,
        willUseFreeQuota: false,
        willUseCredits: false,
        creditsNeeded: 0,
      })
    }

    const wallet = walletResult.value
    const costKobo = query.verificationCostKobo ?? this.defaultVerificationCostKobo

    // Check if wallet is frozen
    if (wallet.isFrozen) {
      return Result.ok({
        isEligible: false,
        reason: 'wallet_frozen',
        message: `Wallet is frozen: ${wallet.frozenReason ?? 'Contact support'}`,
        hasFreeQuota: wallet.freeVerificationQuota.remaining > 0,
        freeVerificationsRemaining: wallet.freeVerificationQuota.remaining,
        hasCredits: wallet.availableBalance.kobo >= costKobo,
        availableCreditsKobo: wallet.availableBalance.kobo,
        verificationCostKobo: costKobo,
        willUseFreeQuota: false,
        willUseCredits: false,
        creditsNeeded: costKobo,
      })
    }

    const hasFreeQuota = wallet.freeVerificationQuota.remaining > 0
    const hasCredits = wallet.availableBalance.kobo >= costKobo

    // Check eligibility - free quota takes priority
    if (hasFreeQuota) {
      return Result.ok({
        isEligible: true,
        reason: 'free_quota_available',
        message: `You have ${wallet.freeVerificationQuota.remaining} free verification(s) remaining this month`,
        hasFreeQuota: true,
        freeVerificationsRemaining: wallet.freeVerificationQuota.remaining,
        hasCredits,
        availableCreditsKobo: wallet.availableBalance.kobo,
        verificationCostKobo: costKobo,
        willUseFreeQuota: true,
        willUseCredits: false,
        creditsNeeded: 0,
      })
    }

    if (hasCredits) {
      return Result.ok({
        isEligible: true,
        reason: 'credits_available',
        message: 'Verification will be charged from your wallet credits',
        hasFreeQuota: false,
        freeVerificationsRemaining: 0,
        hasCredits: true,
        availableCreditsKobo: wallet.availableBalance.kobo,
        verificationCostKobo: costKobo,
        willUseFreeQuota: false,
        willUseCredits: true,
        creditsNeeded: costKobo,
      })
    }

    // Insufficient funds
    const creditsNeeded = costKobo - wallet.availableBalance.kobo
    return Result.ok({
      isEligible: false,
      reason: 'insufficient_funds',
      message: `Insufficient credits. You need NGN ${(creditsNeeded / 100).toFixed(2)} more`,
      hasFreeQuota: false,
      freeVerificationsRemaining: 0,
      hasCredits: false,
      availableCreditsKobo: wallet.availableBalance.kobo,
      verificationCostKobo: costKobo,
      willUseFreeQuota: false,
      willUseCredits: false,
      creditsNeeded,
    })
  }
}
