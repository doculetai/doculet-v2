/**
 * Fetch Bank Statements API Route
 *
 * POST /api/v2/banking/:id/fetch-statements - Fetch and store bank statements
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { FetchBankStatementCommand, type TransactionInput } from '@/application/banking'
import {
  requireAuth,
  handleError,
  createdResponse,
  validateBody,
  validateParams,
  uuidSchema,
  fetchBankStatementSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * Transaction schema for incoming statement transactions
 */
const transactionSchema = z.object({
  reference: z.string().optional(),
  type: z.enum(['credit', 'debit']),
  amount: z.number(),
  currency: z.string().length(3),
  narration: z.string(),
  date: z.coerce.date(),
  category: z.enum([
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
  ]).optional().transform(val => val as import('@/domain/banking/entities/statement-transaction').TransactionCategory | undefined),
  balance: z.number().optional(),
})

/**
 * Extended schema for fetch statements request body
 */
const fetchStatementsBodySchema = fetchBankStatementSchema.extend({
  transactions: z.array(transactionSchema).default([]),
})

type Params = Promise<{ id: string }>

/**
 * POST /api/v2/banking/:id/fetch-statements
 *
 * Stores fetched bank statements for a specific account.
 * Called after fetching statements from Mono API.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(fetchStatementsBodySchema, body)

    // Map transactions to the expected format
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
