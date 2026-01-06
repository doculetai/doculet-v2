/**
 * Statement Analysis API Route
 *
 * POST /api/v2/banking/:id/statements/analyze - Analyze statement data
 *
 * Analyzes bank statement transactions to provide insights on:
 * - Income patterns and stability
 * - Spending by category
 * - Recurring transactions
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { AnalyzeStatementQuery } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
  validateBody,
  validateParams,
  uuidSchema,
} from '../../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

// Schema for analysis request
const analyzeStatementSchema = z.object({
  // Optional: specific statement ID to analyze
  statementId: z.string().uuid().optional(),
  // Optional: date range for analysis
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
}).refine(
  (data) => {
    // If startDate is provided, endDate must also be provided and vice versa
    if (data.startDate && !data.endDate) return false
    if (!data.startDate && data.endDate) return false
    // If both dates are provided, start must be before end
    if (data.startDate && data.endDate && data.startDate > data.endDate) return false
    return true
  },
  {
    message: 'Both startDate and endDate must be provided, and startDate must be before endDate',
  }
)

type Params = Promise<{ id: string }>

/**
 * POST /api/v2/banking/:id/statements/analyze
 *
 * Analyze bank statement data for insights.
 *
 * Request body:
 * - statementId?: string - Optional specific statement ID to analyze
 * - startDate?: string - Optional start date for date range analysis
 * - endDate?: string - Optional end date for date range analysis
 *
 * If no parameters provided, analyzes the most recent statement.
 *
 * Response:
 * - period: { start, end } - Analysis period
 * - incomeAnalysis: Income patterns and stability
 * - spendingAnalysis: Spending by category
 * - recurringTransactions: Detected recurring patterns
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    // Parse body (may be empty for default analysis)
    let body = {}
    try {
      const rawBody = await req.text()
      if (rawBody) {
        body = JSON.parse(rawBody)
      }
    } catch {
      // Empty body is acceptable
    }

    const data = validateBody(analyzeStatementSchema, body)

    const mediator = await getMediator()
    const result = await mediator.query(
      new AnalyzeStatementQuery(
        id,
        user.id,
        data.statementId,
        data.startDate,
        data.endDate
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ analysis: result.value })
  } catch (error) {
    return handleError(error)
  }
}
