/**
 * Server Actions for Data Fetching
 *
 * Server-side functions that fetch data using the mediator pattern.
 * These actions are called from server components to fetch initial data,
 * which is then passed to client components for hydration.
 *
 * @module interface/api/server-actions
 */

import 'server-only'

import { getMediator } from '@/application/mediator-instance'
import { getServerUserId } from '@/lib/auth/server-helpers'
import { Result } from '@/domain/shared/types'

// Document queries
import {
  GetUserDocumentsQuery,
  GetDocumentStatisticsQuery,
} from '@/application/document'

// Verification queries
import {
  GetVerificationStatisticsQuery,
} from '@/application/verification'

// Types
import type { DocumentSummaryDTO, DocumentStatisticsDTO } from '@/application/document/dto'
import type { VerificationStatisticsDTO } from '@/application/verification/dto'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import type { PaginatedResult } from '@/application/shared/cqrs'

// ============================================================================
// Document Server Actions
// ============================================================================

/**
 * Document list filters for server-side fetching
 */
export interface ServerDocumentFilters {
  status?: DocumentStatusType
  type?: DocumentTypeValue
  search?: string
}

/**
 * Initial data structure for documents page
 */
export interface DocumentsPageInitialData {
  documents?: {
    items: DocumentSummaryDTO[]
    total: number
    hasMore: boolean
  }
  statistics?: {
    total: number
    verified: number
    pending: number
    processing: number
  }
  error?: string
}

/**
 * Fetch documents for the current user on the server
 *
 * This function is meant to be called from server components to fetch
 * initial document data. The data is then passed to client components
 * for interactivity (filtering, pagination, etc.).
 */
export async function fetchUserDocuments(
  filters?: ServerDocumentFilters,
  page: number = 1,
  limit: number = 20
): Promise<DocumentsPageInitialData> {
  const userId = await getServerUserId()

  if (!userId) {
    return { error: 'Not authenticated' }
  }

  const mediator = await getMediator()

  // Build query options
  const options: {
    status?: DocumentStatusType | DocumentStatusType[]
    documentType?: DocumentTypeValue | DocumentTypeValue[]
    page?: number
    limit?: number
    sortField?: 'createdAt' | 'updatedAt' | 'name' | 'status'
    sortDirection?: 'asc' | 'desc'
  } = {
    page,
    limit,
    sortField: 'createdAt',
    sortDirection: 'desc',
  }

  if (filters?.status) {
    options.status = filters.status
  }

  if (filters?.type) {
    options.documentType = filters.type
  }

  // Fetch documents
  const result = await mediator.query(
    new GetUserDocumentsQuery(userId, options)
  )

  if (Result.isErr(result)) {
    return { error: result.error.message }
  }

  const data = result.value as PaginatedResult<DocumentSummaryDTO>

  // Calculate statistics from the fetched documents
  const statistics = {
    total: data.total,
    verified: data.items.filter((d) => d.status === 'verified').length,
    pending: data.items.filter((d) => d.status === 'pending').length,
    processing: data.items.filter((d) => d.status === 'processing').length,
  }

  return {
    documents: {
      items: data.items,
      total: data.total,
      hasMore: data.hasMore,
    },
    statistics,
  }
}

/**
 * Fetch document statistics for the current user
 */
export async function fetchDocumentStatistics(): Promise<DocumentStatisticsDTO | null> {
  const userId = await getServerUserId()

  if (!userId) {
    return null
  }

  const mediator = await getMediator()

  const result = await mediator.query(
    new GetDocumentStatisticsQuery(userId)
  )

  if (Result.isErr(result)) {
    return null
  }

  return result.value as DocumentStatisticsDTO
}

// ============================================================================
// Verification Server Actions
// ============================================================================

/**
 * Initial data structure for verifications page
 */
export interface VerificationsPageInitialData {
  verifications?: {
    items: VerificationSummaryDTO[]
    total: number
    hasMore: boolean
  }
  statistics?: {
    total: number
    completed: number
    inProgress: number
    pending: number
    failed: number
  }
  error?: string
}

/**
 * Fetch verifications for the current user on the server
 *
 * Note: page and limit parameters are reserved for future pagination support
 * when the verification list API is fully implemented.
 */
export async function fetchUserVerifications(
  _page: number = 1,
  _limit: number = 20
): Promise<VerificationsPageInitialData> {
  const userId = await getServerUserId()

  if (!userId) {
    return { error: 'Not authenticated' }
  }

  const mediator = await getMediator()

  // Fetch verification statistics for the user
  const statsResult = await mediator.query(
    new GetVerificationStatisticsQuery(userId)
  )

  const initialData: VerificationsPageInitialData = {}

  if (Result.isOk(statsResult)) {
    const stats = statsResult.value as VerificationStatisticsDTO
    initialData.statistics = {
      total: stats.total,
      completed: stats.verified ?? 0,
      inProgress: 0, // Not directly available in current DTO
      pending: stats.pending ?? 0,
      failed: stats.rejected ?? 0,
    }
  }

  // Note: GetDocumentVerificationsQuery requires a documentId, not userId
  // For user verifications, we would need a different query or API endpoint
  // For now, return empty items - the client component will fetch via API
  initialData.verifications = {
    items: [],
    total: initialData.statistics?.total ?? 0,
    hasMore: false,
  }

  return initialData
}

/**
 * Fetch verification statistics for the current user
 */
export async function fetchVerificationStatistics(): Promise<VerificationStatisticsDTO | null> {
  const userId = await getServerUserId()

  if (!userId) {
    return null
  }

  const mediator = await getMediator()

  const result = await mediator.query(
    new GetVerificationStatisticsQuery(userId)
  )

  if (Result.isErr(result)) {
    return null
  }

  return result.value as VerificationStatisticsDTO
}
