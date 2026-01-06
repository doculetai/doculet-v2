/**
 * Bank Statements API Routes
 *
 * GET  /api/v2/banking/:id/statements - List statements for account
 * POST /api/v2/banking/:id/statements - Fetch/store a new statement
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetBankStatementsQuery,
  FetchBankStatementCommand,
  type TransactionInput,
} from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
  createdResponse,
  validateBody,
  validateQuery,
  validateParams,
  uuidSchema,
  listBankStatementsQuerySchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

// Schema for storing a fetched statement
const storeStatementSchema = z.object({
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  transactions: z.array(
    z.object({
      reference: z.string().optional(),
      type: z.enum(['credit', 'debit']),
      amount: z.number(),
      currency: z.string().length(3).default('NGN'),
      narration: z.string(),
      date: z.coerce.date(),
      category: z
        .enum([
          'transfer',
          'payment',
          'withdrawal',
          'deposit',
          'fee',
          'interest',
          'salary',
          'refund',
          'purchase',
          'other',
        ])
        .optional(),
      balance: z.number().optional(),
    })
  ),
})

type Params = Promise<{ id: string }>

/**
 * GET /api/v2/banking/:id/statements
 *
 * List bank statements for a specific account.
 * Supports optional date filtering.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const query = validateQuery(listBankStatementsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetBankStatementsQuery(
        id,
        user.id,
        query.startDate,
        query.endDate
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ statements: result.value })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/banking/:id/statements
 *
 * Store a fetched bank statement. This is called after fetching
 * transaction data from Mono API.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(storeStatementSchema, body)

    // Convert to TransactionInput format
    const transactions: TransactionInput[] = data.transactions.map((tx) => ({
      reference: tx.reference,
      type: tx.type,
      amount: tx.amount,
      currency: tx.currency,
      narration: tx.narration,
      date: tx.date,
      category: tx.category,
      balance: tx.balance,
    }))

    const mediator = await getMediator()
    const result = await mediator.send(
      new FetchBankStatementCommand(
        id,
        data.startDate,
        data.endDate,
        transactions
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ statementId: result.value })
  } catch (error) {
    return handleError(error)
  }
}
