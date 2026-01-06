/**
 * Admin Transactions API Route
 *
 * GET /api/v2/admin/transactions - List all transactions (admin only)
 */

import { NextRequest } from 'next/server'
// import { Result } from '@/domain/shared/types'
// import { getMediator } from '@/application/mediator-instance'
import {
  requireRole,
  paginatedResponse,
  handleError,
  validateQuery,
  paginationSchema,
} from '../../_shared'
import { z } from 'zod'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
// import { TransactionMapper } from '@/infrastructure/persistence/mappers/transaction-mapper'
// import type { TransactionPersistenceData } from '@/infrastructure/persistence/mappers/transaction-mapper'

// Query schema for listing transactions
const listTransactionsSchema = paginationSchema.extend({
  type: z.string().optional(),
  status: z.string().optional(),
  userType: z.string().optional(),
  userId: z.string().uuid().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'amount']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * GET /api/v2/admin/transactions
 *
 * List all transactions across the platform (admin only).
 * Supports pagination, filtering, and sorting.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(listTransactionsSchema, req.nextUrl.searchParams)

    const client = createAdminClient()
    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const offset = (page - 1) * limit

    // Build query
    let query = client
      .from('transactions')
      .select(`
        *,
        wallets!inner(
          user_id,
          profiles!inner(
            email,
            first_name,
            last_name
          )
        )
      `, { count: 'exact' })

    // Apply filters
    if (params.type) {
      query = query.eq('type', params.type)
    }
    if (params.status) {
      query = query.eq('status', params.status)
    }
    if (params.userId) {
      query = query.eq('wallets.user_id', params.userId)
    }
    if (params.dateFrom) {
      query = query.gte('created_at', params.dateFrom)
    }
    if (params.dateTo) {
      query = query.lte('created_at', params.dateTo)
    }
    if (params.search) {
      query = query.or(`reference.ilike.%${params.search}%,description.ilike.%${params.search}%`)
    }

    // Apply sorting
    const sortColumn = params.sortBy === 'amount' ? 'amount_kobo' : params.sortBy === 'updatedAt' ? 'updated_at' : 'created_at'
    query = query.order(sortColumn, { ascending: params.sortOrder === 'asc' })

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data, count, error } = await query

    if (error) {
      return handleError(new Error(`Failed to fetch transactions: ${error.message}`))
    }

    // Map to admin transaction format
    const transactions = (data ?? []).map((row: any) => {
      const profile = row.wallets?.profiles
      const userName = profile
        ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.email
        : 'Unknown User'

      return {
        id: row.id,
        reference: row.reference || row.id,
        type: row.type || 'unknown',
        userId: row.wallets?.user_id || 'unknown',
        userName,
        userEmail: profile?.email || 'unknown',
        userType: 'user', // TODO: Get from user role
        amount: row.amount_kobo || 0,
        currency: row.currency || 'NGN',
        status: row.status || 'pending',
        description: row.description || row.type || 'Transaction',
        paymentMethod: row.payment_method || undefined,
        gatewayReference: row.gateway_reference || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        completedAt: row.completed_at || undefined,
      }
    })

    return paginatedResponse({
      items: transactions,
      total: count ?? 0,
      page,
      limit,
      hasMore: offset + transactions.length < (count ?? 0),
    })
  } catch (error) {
    return handleError(error)
  }
}

