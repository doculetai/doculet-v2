/**
 * Transactions API Routes
 *
 * GET  /api/v2/transactions - List user's transactions
 * POST /api/v2/transactions - Create a new transaction
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserTransactionsQuery,
  CreateTransactionCommand,
} from '@/application/payment'
import {
  requireAuth,
  requireRole,
  paginatedResponse,
  createdResponse,
  handleError,
  validateQuery,
  validateBody,
  listTransactionsQuerySchema,
  transactionTypeSchema,
  uuidSchema,
} from '../_shared'
import { z } from 'zod'

const createTransactionSchema = z.object({
  userId: uuidSchema,
  amountKobo: z.number().int().positive('Amount must be positive'),
  transactionType: transactionTypeSchema,
  description: z.string().min(1, 'Description is required').max(500),
  provider: z.enum(['paystack', 'manual', 'system']).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

/**
 * GET /api/v2/transactions
 *
 * List transactions for the authenticated user.
 * Supports filtering by type, status, and date range.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listTransactionsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetUserTransactionsQuery(user.id, {
        page: params.page,
        limit: params.limit,
        transactionType: params.type,
        status: params.status,
        startDate: params.startDate,
        endDate: params.endDate,
        sortField: params.sortBy,
        sortDirection: params.sortOrder,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const paginatedResult = result.value as {
      transactions: unknown[]
      total: number
      hasMore: boolean
    }

    return paginatedResponse({
      items: paginatedResult.transactions,
      total: paginatedResult.total,
      page: params.page,
      limit: params.limit,
      hasMore: paginatedResult.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/transactions
 *
 * Create a new transaction.
 * Admin only operation.
 */
export async function POST(req: NextRequest) {
  try {
    // Admin only operation
    await requireRole(req, 'admin')
    const body = await req.json()
    const data = validateBody(createTransactionSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateTransactionCommand(
        data.userId,
        data.amountKobo,
        data.transactionType,
        data.description,
        data.provider,
        data.metadata
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ transactionId: result.value })
  } catch (error) {
    return handleError(error)
  }
}
