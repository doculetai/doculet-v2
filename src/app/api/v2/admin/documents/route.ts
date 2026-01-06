/**
 * Admin Documents List API Route
 *
 * GET /api/v2/admin/documents - List all documents (admin only)
 */

/**
 * Admin Documents List API Route
 *
 * GET /api/v2/admin/documents - List all documents (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetAllDocumentsQuery,
  type GetAllDocumentsFilters,
  type GetAllDocumentsSortOptions,
} from '@/application/document/queries/get-all-documents'
import {
  requireRole,
  paginatedResponse,
  handleError,
  validateQuery,
  paginationSchema,
  errorResponse,
} from '../../_shared'
import { z } from 'zod'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

// Query schema for listing documents
const listDocumentsSchema = paginationSchema.extend({
  type: z.string().optional(),
  status: z.string().optional(),
  userId: z.string().uuid().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'name', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * GET /api/v2/admin/documents
 *
 * List all documents across the platform (admin only).
 * Supports pagination, filtering by type/status/user, and sorting.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(listDocumentsSchema, req.nextUrl.searchParams)

    // Build filters
    const filters: GetAllDocumentsFilters = {}
    if (params.userId) filters.userId = params.userId
    if (params.type) filters.documentType = params.type as DocumentTypeValue
    if (params.status) filters.status = params.status as DocumentStatusType
    if (params.search) filters.search = params.search

    // Build sort options
    const sort: GetAllDocumentsSortOptions = {
      field: params.sortBy,
      direction: params.sortOrder,
    }

    // Build pagination
    const pagination = {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    }

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetAllDocumentsQuery(filters, sort, pagination)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const data = result.value
    if (!data || typeof data !== 'object' || !('items' in data)) {
      return errorResponse('Invalid response from query', 'INTERNAL_ERROR', 500)
    }
    return paginatedResponse(data as { items: unknown[]; total: number; page: number; limit: number; hasMore: boolean })
  } catch (error) {
    return handleError(error)
  }
}

