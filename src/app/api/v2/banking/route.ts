/**
 * Bank Account API Routes
 *
 * GET  /api/v2/banking - List user's bank accounts
 * POST /api/v2/banking - Link a new bank account
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserBankAccountsQuery,
  LinkBankAccountCommand,
} from '@/application/banking'
import {
  requireAuth,
  createdResponse,
  handleError,
  paginatedResponse,
  validateBody,
  validateQuery,
  linkBankAccountSchema,
  listBankAccountsQuerySchema,
} from '../_shared'

/**
 * GET /api/v2/banking
 *
 * List all bank accounts for the authenticated user.
 * Supports pagination, filtering by status, and sorting.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listBankAccountsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetUserBankAccountsQuery(user.id, {
        status: params.status,
        bankCode: params.bankCode,
        currency: params.currency,
        needsReauth: params.needsReauth,
        sortField: params.sortBy,
        sortDirection: params.sortOrder,
        page: params.page,
        limit: params.limit,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Type assertion for the result value
    const data = result.value as {
      accounts: unknown[]
      total: number
      page: number
      limit: number
      hasMore: boolean
    }

    return paginatedResponse({
      items: data.accounts,
      total: data.total,
      page: data.page,
      limit: data.limit,
      hasMore: data.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/banking
 *
 * Link a new bank account. Called after Mono Connect widget completes.
 * The client should exchange the Mono authorization code first, then
 * provide the account details from Mono to this endpoint.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(linkBankAccountSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new LinkBankAccountCommand(
        user.id,
        data.monoAccountId,
        data.accountName,
        data.accountNumber,
        data.bankName,
        data.bankCode,
        data.accountType,
        data.currency,
        data.balance
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ id: result.value })
  } catch (error) {
    return handleError(error)
  }
}
