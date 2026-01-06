/**
 * Payment API Routes
 *
 * POST /api/v2/payments - Initialize a new payment
 * GET  /api/v2/payments - List user's payments
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  InitializePaymentCommand,
  GetUserPaymentsQuery,
  type PaymentSummaryDTO,
} from '@/application/payment'
import {
  requireAuth,
  createdResponse,
  handleError,
  paginatedResponse,
  validateBody,
  validateQuery,
  paginationSchema,
  initializePaymentSchema,
  withCacheHeaders,
  type PaginatedData,
} from '../_shared'
import { z } from 'zod'

// Query schema for listing payments
const listPaymentsSchema = paginationSchema.extend({
  status: z.enum(['pending', 'success', 'failed', 'refunded', 'expired']).optional(),
  email: z.string().email().optional(),
  sortBy: z.enum(['initiatedAt', 'completedAt', 'amount', 'status']).default('initiatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * POST /api/v2/payments
 *
 * Initialize a new PayStack payment transaction.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = validateBody(initializePaymentSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new InitializePaymentCommand(
        user.id,
        body.amountKobo,
        body.email,
        body.description,
        body.callbackUrl,
        body.metadata,
        body.paymentMethod
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * GET /api/v2/payments
 *
 * List all payments for the authenticated user.
 * Supports pagination, filtering by status/email, and sorting.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listPaymentsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetUserPaymentsQuery(user.id, {
        filters: {
          status: params.status,
          email: params.email,
        },
        sort: {
          field: params.sortBy,
          direction: params.sortOrder,
        },
        page: params.page,
        limit: params.limit,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const response = paginatedResponse(result.value as PaginatedData<PaymentSummaryDTO>)
    return withCacheHeaders(response, {
      maxAge: 30,
      staleWhileRevalidate: 60,
      public: false, // Private cache (user-specific data)
    })
  } catch (error) {
    return handleError(error)
  }
}

