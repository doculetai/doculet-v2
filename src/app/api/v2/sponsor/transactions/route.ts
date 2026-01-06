/**
 * Sponsor Transactions API Routes
 *
 * GET /api/v2/sponsor/transactions - List transactions for a sponsor
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetUserTransactionsQuery } from '@/application/payment'
import {
  requireAuth,
  handleError,
  validateQuery,
  paginationSchema,
  paginatedResponse,
  errorResponse,
} from '../../_shared'
import { z } from 'zod'
import { TRANSACTION_STATUSES } from '@/domain/payment/value-objects/transaction-status'

// Sponsor-specific transaction types
const SPONSOR_TRANSACTION_TYPES = ['credit_purchase', 'verification_fee', 'credit_allocation', 'refund'] as const

const listSponsorTransactionsSchema = paginationSchema.extend({
  type: z.enum(SPONSOR_TRANSACTION_TYPES).optional(),
  status: z.enum(TRANSACTION_STATUSES).optional(),
  dateFrom: z.string().date().optional(),
  dateTo: z.string().date().optional(),
})

type TransactionTypeValue = 'credit' | 'debit' | 'reserve' | 'release'

/**
 * Map sponsor transaction type to domain transaction type(s)
 */
function mapSponsorTypeToDomainType(sponsorType: string): TransactionTypeValue[] | undefined {
  switch (sponsorType) {
    case 'credit_purchase':
    case 'credit_allocation':
      return ['credit']
    case 'verification_fee':
      return ['debit']
    case 'refund':
      // Refunds are identified by status, not type
      return undefined
    default:
      return undefined
  }
}

/**
 * GET /api/v2/sponsor/transactions
 *
 * List transactions for the authenticated sponsor.
 * Supports filtering by type, status, and date range.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse('Only sponsors can access this endpoint', 'FORBIDDEN', 403)
    }

    const params = validateQuery(listSponsorTransactionsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Map date strings to Date objects if provided
    const startDate = params.dateFrom ? new Date(params.dateFrom) : undefined
    const endDate = params.dateTo ? new Date(params.dateTo) : undefined

    // Map sponsor type to domain type(s)
    const domainTransactionType = params.type ? mapSponsorTypeToDomainType(params.type) : undefined
    
    // For refunds, filter by status instead of type
    const statusFilter = params.type === 'refund' 
      ? 'refunded' 
      : params.status

    const result = await mediator.query(
      new GetUserTransactionsQuery(user.id, {
        page: params.page,
        limit: params.limit,
        transactionType: domainTransactionType,
        status: statusFilter,
        startDate,
        endDate,
        sortField: 'createdAt',
        sortDirection: 'desc',
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const paginatedResult = result.value as { transactions: unknown[]; total: number; hasMore: boolean }

    // Map TransactionSummaryDTO to SponsorTransaction format
    const items = paginatedResult.transactions.map((tx: any) => {
      // Map domain transaction type to sponsor-specific type
      let sponsorType: 'credit_purchase' | 'verification_fee' | 'credit_allocation' | 'refund' = 'credit_purchase'
      
      if (tx.status === 'refunded') {
        sponsorType = 'refund'
      } else if (tx.transactionType === 'debit') {
        sponsorType = 'verification_fee'
      } else if (tx.transactionType === 'credit') {
        // Check description to determine if it's a purchase or allocation
        const desc = tx.description?.toLowerCase() || ''
        if (desc.includes('allocation') || desc.includes('allocate')) {
          sponsorType = 'credit_allocation'
        } else {
          sponsorType = 'credit_purchase'
        }
      }

      // Map status (domain uses 'refunded' but sponsor expects 'reversed' for refunds)
      let sponsorStatus: 'pending' | 'completed' | 'failed' | 'reversed' = tx.status
      if (tx.status === 'refunded') {
        sponsorStatus = 'reversed'
      }

      return {
        id: tx.id,
        type: sponsorType,
        amount: tx.amountKobo,
        currency: 'NGN',
        status: sponsorStatus,
        description: tx.description,
        reference: tx.reference,
        createdAt: tx.createdAt,
        completedAt: undefined, // TransactionSummaryDTO doesn't include completedAt
        studentName: undefined, // Would need to enrich from metadata if available
        documentName: undefined, // Would need to enrich from metadata if available
      }
    })

    return paginatedResponse({
      items,
      total: paginatedResult.total,
      page: params.page,
      limit: params.limit,
      hasMore: paginatedResult.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

