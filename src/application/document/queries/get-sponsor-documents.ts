/**
 * Get Sponsor Documents Query
 *
 * Retrieves all documents shared with a sponsor (via document_shares table) with pagination.
 * Includes student information for sponsor dashboard views.
 */

import { BaseQuery, type IQueryHandler, type PaginatedResult } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { createClient } from '@/lib/supabase/server'
// DocumentSummaryDTO unused but kept for future reference
// import type { DocumentSummaryDTO } from '../dto'

/**
 * Shared document with student information for sponsor views
 */
export interface SponsorSharedDocumentDTO {
  id: string
  documentId: string
  studentId: string
  studentName: string
  studentEmail: string
  documentType: string
  documentName: string
  fileName: string
  fileSize: number
  uploadDate: string
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'expired'
  sharedAt: string
  expiresAt?: string
}

/**
 * Query to get all documents shared with a sponsor
 */
export class GetSponsorDocumentsQuery extends BaseQuery<PaginatedResult<SponsorSharedDocumentDTO>> {
  readonly queryType = 'document.getSponsorDocuments'

  constructor(
    readonly sponsorId: string,
    readonly filters?: {
      studentId?: string
      documentType?: string
      verificationStatus?: 'pending' | 'verified' | 'rejected' | 'expired'
      search?: string
      dateFrom?: string
      dateTo?: string
    },
    readonly page?: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorDocumentsQuery
 */
export class GetSponsorDocumentsHandler
  implements IQueryHandler<GetSponsorDocumentsQuery, PaginatedResult<SponsorSharedDocumentDTO>>
{
  readonly handlesQuery = 'document.getSponsorDocuments'

  async execute(
    query: GetSponsorDocumentsQuery
  ): Promise<Result<PaginatedResult<SponsorSharedDocumentDTO>, ApplicationError>> {
    // 1. Validate sponsor ID
    const sponsorIdResult = UserId.create(query.sponsorId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsor ID format'
        )
      )
    }

    const page = query.page ?? 1
    const limit = query.limit ?? 20
    const offset = (page - 1) * limit

    try {
      const supabase = await createClient()

      // 2. Build query to get documents shared with sponsor
      // Query document_shares and join with documents and profiles
      // Note: Using type assertion because document_shares may not be in generated types yet
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let dbQuery = (supabase as any)
        .from('document_shares')
        .select(
          `
          id,
          document_id,
          owner_id,
          created_at,
          expires_at,
          documents(
            id,
            user_id,
            document_type,
            name,
            created_at
          ),
          profiles!document_shares_owner_id_fkey(
            id,
            first_name,
            last_name,
            email
          )
        `,
          { count: 'exact' }
        )
        .eq('shared_with_id', sponsorIdResult.value.value)
        .eq('status', 'active')
        .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)

      // 3. Apply filters
      if (query.filters?.studentId) {
        dbQuery = dbQuery.eq('owner_id', query.filters.studentId)
      }

      // Note: document_type filter will be applied after fetching since it's in a nested relation

      if (query.filters?.dateFrom) {
        dbQuery = dbQuery.gte('created_at', query.filters.dateFrom)
      }

      if (query.filters?.dateTo) {
        dbQuery = dbQuery.lte('created_at', query.filters.dateTo)
      }

      // 4. Apply pagination
      dbQuery = dbQuery.order('created_at', { ascending: false }).range(offset, offset + limit - 1)

      const { data, count, error } = await dbQuery

      if (error) {
        console.error('GetSponsorDocuments error:', error)
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.PERSISTENCE_ERROR,
            `Failed to fetch shared documents: ${error.message}`
          )
        )
      }

      // 5. Get document versions and verification statuses
      const documentIds = (data ?? [])
        .map((row: any) => {
          const doc = Array.isArray(row.documents) ? row.documents[0] : row.documents
          return doc?.id
        })
        .filter((id: any): id is string => !!id)

      let documentVersions: Record<string, { file_name: string; file_size_bytes: number }> = {}
      let verificationStatuses: Record<string, 'pending' | 'verified' | 'rejected' | 'expired'> = {}

      if (documentIds.length > 0) {
        // Get document versions
        const { data: versions } = await supabase
          .from('document_versions')
          .select('document_id, file_name, file_size_bytes, is_current_version')
          .in('document_id', documentIds)
          .eq('is_current_version', true)

        if (versions) {
          documentVersions = Object.fromEntries(
            versions.map((v: any) => [v.document_id, { file_name: v.file_name, file_size_bytes: v.file_size_bytes }])
          )
        }

        // Get verification statuses
        const { data: verifications } = await supabase
          .from('verifications')
          .select('document_id, status')
          .in('document_id', documentIds)

        if (verifications) {
          verificationStatuses = Object.fromEntries(
            verifications.map((v: any) => [
              v.document_id,
              v.status === 'completed' ? 'verified' : v.status === 'failed' ? 'rejected' : 'pending',
            ])
          )
        }
      }

      // 6. Map to DTOs
      const mappedItems = (data ?? [])
        .map((row: any): SponsorSharedDocumentDTO | null => {
          const document = Array.isArray(row.documents) ? row.documents[0] : row.documents
          const student = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
          const version = document?.id ? documentVersions[document.id] : null
          const verificationStatus: 'pending' | 'verified' | 'rejected' | 'expired' =
            (document?.id ? verificationStatuses[document.id] : null) || 'pending'

          // Filter by document type if specified
          if (query.filters?.documentType && document?.document_type !== query.filters.documentType) {
            return null
          }

          // Filter by verification status if specified
          if (query.filters?.verificationStatus && verificationStatus !== query.filters.verificationStatus) {
            return null
          }

          // Apply search filter if specified
          if (query.filters?.search) {
            const searchLower = query.filters.search.toLowerCase()
            const matches =
              document?.name?.toLowerCase().includes(searchLower) ||
              version?.file_name?.toLowerCase().includes(searchLower) ||
              `${student?.first_name || ''} ${student?.last_name || ''}`.toLowerCase().includes(searchLower) ||
              student?.email?.toLowerCase().includes(searchLower)

            if (!matches) {
              return null
            }
          }

          const studentName =
            student?.first_name && student?.last_name
              ? `${student.first_name} ${student.last_name}`.trim()
              : student?.first_name || student?.email || 'Unknown Student'

          return {
            id: row.id,
            documentId: document?.id || '',
            studentId: document?.user_id || row.owner_id,
            studentName,
            studentEmail: student?.email || '',
            documentType: document?.document_type || 'other',
            documentName: document?.name || version?.file_name || 'Unknown Document',
            fileName: version?.file_name || 'unknown',
            fileSize: version?.file_size_bytes || 0,
            uploadDate: document?.created_at || row.created_at,
            verificationStatus,
            sharedAt: row.created_at,
            expiresAt: row.expires_at || undefined,
          }
        })
      const items: SponsorSharedDocumentDTO[] = (mappedItems as (SponsorSharedDocumentDTO | null)[]).filter(
        (item): item is SponsorSharedDocumentDTO => item !== null
      )

      // Re-count after filtering
      const filteredTotal = query.filters?.search || query.filters?.verificationStatus
        ? items.length
        : count ?? 0

      return Result.ok({
        items,
        total: filteredTotal,
        hasMore: (count ?? 0) > offset + items.length,
      })
    } catch (error) {
      console.error('GetSponsorDocuments unexpected error:', error)
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          error instanceof Error ? error.message : 'Failed to fetch shared documents'
        )
      )
    }
  }
}

