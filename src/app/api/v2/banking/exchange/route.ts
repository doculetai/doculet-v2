/**
 * Mono Token Exchange API Route
 *
 * POST /api/v2/banking/exchange - Exchange Mono authorization code for account ID
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { createBankingService } from '@/infrastructure/services/mono'
import {
  requireAuth,
  handleError,
  successResponse,
  badRequestResponse,
  validateBody,
  exchangeMonoCodeSchema,
} from '../../_shared'

/**
 * POST /api/v2/banking/exchange
 *
 * Exchange a Mono Connect authorization code for account details.
 * This is called immediately after Mono Connect widget success callback.
 * Returns account details that can then be used to link the account.
 */
export async function POST(req: NextRequest) {
  try {
    await requireAuth(req)
    const body = await req.json()
    const data = validateBody(exchangeMonoCodeSchema, body)

    const bankingService = createBankingService()

    // Check if Mono is configured
    if (!bankingService.isConfigured()) {
      return badRequestResponse('Banking service is not configured', {
        hint: 'Mono API keys are not set',
      })
    }

    // Exchange the code for account ID
    const exchangeResult = await bankingService.exchangeToken(data.code)

    if (Result.isErr(exchangeResult)) {
      return handleError(exchangeResult.error)
    }

    const { accountId } = exchangeResult.value

    // Fetch account details from Mono
    const detailsResult = await bankingService.getAccountDetails(accountId)

    if (Result.isErr(detailsResult)) {
      // If we can't get details but exchange succeeded, return just the ID
      return successResponse({
        monoAccountId: accountId,
        accountDetails: null,
        requiresManualEntry: true,
      })
    }

    const details = detailsResult.value

    // Fetch current balance
    const balanceResult = await bankingService.getBalance(accountId)
    const balance = Result.isOk(balanceResult) ? balanceResult.value : null

    return successResponse({
      monoAccountId: accountId,
      accountDetails: {
        accountName: details.accountName,
        accountNumber: details.accountNumber,
        bankName: details.bankName,
        bankCode: details.bankCode,
        accountType: details.accountType,
        currency: details.currency,
        bvn: details.bvn ? `***${details.bvn.slice(-4)}` : null, // Mask BVN
      },
      balance: balance
        ? {
            amount: balance.availableBalance,
            currency: balance.currency,
            availableBalance: balance.availableBalance,
            ledgerBalance: balance.ledgerBalance,
          }
        : null,
      requiresManualEntry: false,
    })
  } catch (error) {
    return handleError(error)
  }
}
