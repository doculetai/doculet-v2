/**
 * Document API Routes
 *
 * GET  /api/v2/documents - List user's documents
 * POST /api/v2/documents - Upload a new document
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserDocumentsQuery,
  UploadDocumentCommand,
} from '@/application/document'
import {
  requireAuth,
  createdResponse,
  handleError,
  paginatedResponse,
  validateBody,
  validateQuery,
  paginationSchema,
  uploadDocumentSchema,
  withCacheHeaders,
} from '../_shared'
import { z } from 'zod'

// Query schema for listing documents
const listDocumentsSchema = paginationSchema.extend({
  type: z.string().optional(),
  status: z.enum(['draft', 'uploading', 'uploaded', 'processing', 'analyzed', 'verified', 'rejected', 'expired', 'archived']).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'name', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * GET /api/v2/documents
 *
 * List all documents for the authenticated user.
 * Supports pagination, filtering by type/status, and sorting.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listDocumentsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetUserDocumentsQuery(user.id, {
        page: params.page,
        limit: params.limit,
        documentType: params.type as 'bank_statement' | 'proof_of_funds' | 'sponsorship_letter' | 'identity_document' | 'tax_return' | 'employment_letter' | 'scholarship_letter' | 'loan_approval' | 'property_valuation' | 'investment_portfolio' | 'other' | undefined,
        status: params.status,
        sortField: params.sortBy,
        sortDirection: params.sortOrder,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const paginatedResult = result.value as { items: unknown[]; total: number; hasMore: boolean }
    const response = paginatedResponse({
      items: paginatedResult.items,
      total: paginatedResult.total,
      page: params.page,
      limit: params.limit,
      hasMore: paginatedResult.hasMore,
    })
    // Add cache headers for GET requests (30s cache, 60s stale-while-revalidate)
    return withCacheHeaders(response, {
      maxAge: 30,
      staleWhileRevalidate: 60,
      public: false, // Private cache (user-specific data)
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/documents
 *
 * Upload a new document. The file should already be uploaded to storage,
 * and this endpoint creates the document record with the file URL.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(uploadDocumentSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new UploadDocumentCommand(
        user.id,
        data.type,
        data.fileName,        // fileName
        data.fileSize,        // fileSizeBytes
        data.mimeType,        // mimeType
        data.fileUrl,         // storageKey (the URL/path where file is stored)
        data.fileHash ?? ''   // fileHash - TODO: require in schema or generate server-side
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
