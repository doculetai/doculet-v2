/**
 * Fraud Review Queue API Route
 *
 * GET /api/v2/admin/fraud-queue - List documents/verifications flagged for fraud review (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import {
  requireRole,
  paginatedResponse,
  handleError,
  validateQuery,
  paginationSchema,
} from '../../_shared'

// Query schema for fraud queue
const fraudQueueQuerySchema = paginationSchema.extend({
  type: z.enum(['document', 'verification', 'all']).default('all'),
  riskLevel: z.enum(['medium', 'high', 'critical']).optional(),
  sortBy: z.enum(['createdAt', 'riskLevel', 'updatedAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * Fraud queue item interface
 */
interface FraudQueueItemDTO {
  id: string
  type: 'document' | 'verification'
  userId: string
  userEmail: string | null
  userName: string | null
  documentId: string | null
  documentType: string | null
  documentName: string | null
  verificationId: string | null
  verificationTier: string | null
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  fraudFlags: Record<string, unknown> | null
  status: string
  createdAt: string
  updatedAt: string
}

/**
 * GET /api/v2/admin/fraud-queue
 *
 * List documents and verifications flagged for fraud review.
 * Supports filtering by type (document/verification) and risk level.
 *
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(fraudQueueQuerySchema, req.nextUrl.searchParams)

    const client = createAdminClient()
    const items: FraudQueueItemDTO[] = []

    const page = params.page
    const limit = params.limit
    const offset = (page - 1) * limit

    let totalCount = 0

    // Fetch flagged documents
    if (params.type === 'all' || params.type === 'document') {
      let docQuery = client
        .from('documents')
        .select(`
          id,
          user_id,
          type,
          name,
          status,
          created_at,
          updated_at,
          profiles!inner (
            email,
            first_name,
            last_name
          )
        `, { count: 'exact' })
        .eq('status', 'flagged')

      if (params.sortBy === 'createdAt') {
        docQuery = docQuery.order('created_at', { ascending: params.sortOrder === 'asc' })
      } else if (params.sortBy === 'updatedAt') {
        docQuery = docQuery.order('updated_at', { ascending: params.sortOrder === 'asc' })
      }

      const { data: flaggedDocs, count: docCount, error: docError } = await docQuery
        .range(offset, offset + limit - 1)

      if (docError) {
        console.error('Error fetching flagged documents:', docError)
      } else if (flaggedDocs) {
        totalCount += docCount ?? 0
        for (const rawDoc of flaggedDocs) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const doc = rawDoc as any
          const profile = doc.profiles as { email: string; first_name: string | null; last_name: string | null } | null
          items.push({
            id: doc.id,
            type: 'document',
            userId: doc.user_id,
            userEmail: profile?.email ?? null,
            userName: profile ? `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim() || null : null,
            documentId: doc.id,
            documentType: doc.type,
            documentName: doc.name,
            verificationId: null,
            verificationTier: null,
            riskLevel: 'high', // Documents marked as flagged are considered high risk
            fraudFlags: null,
            status: doc.status,
            createdAt: doc.created_at,
            updatedAt: doc.updated_at,
          })
        }
      }
    }

    // Fetch verifications with fraud flags
    if (params.type === 'all' || params.type === 'verification') {
      let verQuery = client
        .from('verifications')
        .select(`
          id,
          document_id,
          user_id,
          tier,
          status,
          risk_level,
          fraud_flags,
          created_at,
          updated_at,
          documents (
            type,
            name
          ),
          profiles!inner (
            email,
            first_name,
            last_name
          )
        `, { count: 'exact' })
        .not('fraud_flags', 'is', null)

      if (params.riskLevel) {
        verQuery = verQuery.eq('risk_level', params.riskLevel)
      } else {
        // Default to medium, high, critical risk levels
        verQuery = verQuery.in('risk_level', ['medium', 'high', 'critical'])
      }

      if (params.sortBy === 'createdAt') {
        verQuery = verQuery.order('created_at', { ascending: params.sortOrder === 'asc' })
      } else if (params.sortBy === 'updatedAt') {
        verQuery = verQuery.order('updated_at', { ascending: params.sortOrder === 'asc' })
      } else if (params.sortBy === 'riskLevel') {
        verQuery = verQuery.order('risk_level', { ascending: params.sortOrder === 'asc' })
      }

      const { data: flaggedVerifications, count: verCount, error: verError } = await verQuery
        .range(offset, offset + limit - 1)

      if (verError) {
        console.error('Error fetching flagged verifications:', verError)
      } else if (flaggedVerifications) {
        totalCount += verCount ?? 0
        for (const rawVer of flaggedVerifications) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const ver = rawVer as any
          const profile = ver.profiles as { email: string; first_name: string | null; last_name: string | null } | null
          const document = ver.documents as { type: string; name: string } | null
          items.push({
            id: ver.id,
            type: 'verification',
            userId: ver.user_id,
            userEmail: profile?.email ?? null,
            userName: profile ? `${profile.first_name ?? ''} ${profile.last_name ?? ''}`.trim() || null : null,
            documentId: ver.document_id,
            documentType: document?.type ?? null,
            documentName: document?.name ?? null,
            verificationId: ver.id,
            verificationTier: ver.tier,
            riskLevel: ver.risk_level as 'low' | 'medium' | 'high' | 'critical',
            fraudFlags: ver.fraud_flags as Record<string, unknown> | null,
            status: ver.status,
            createdAt: ver.created_at,
            updatedAt: ver.updated_at,
          })
        }
      }
    }

    // Sort items if we fetched both types
    if (params.type === 'all') {
      items.sort((a, b) => {
        if (params.sortBy === 'riskLevel') {
          const riskOrder = { critical: 0, high: 1, medium: 2, low: 3 }
          const diff = riskOrder[a.riskLevel] - riskOrder[b.riskLevel]
          return params.sortOrder === 'asc' ? diff : -diff
        }
        const dateA = new Date(params.sortBy === 'updatedAt' ? a.updatedAt : a.createdAt).getTime()
        const dateB = new Date(params.sortBy === 'updatedAt' ? b.updatedAt : b.createdAt).getTime()
        return params.sortOrder === 'asc' ? dateA - dateB : dateB - dateA
      })
    }

    return paginatedResponse({
      items: items.slice(0, limit),
      total: totalCount,
      page,
      limit,
      hasMore: offset + items.length < totalCount,
    })
  } catch (error) {
    return handleError(error)
  }
}
