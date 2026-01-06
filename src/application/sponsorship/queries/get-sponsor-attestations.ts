/**
 * Get Sponsor Attestations Query
 *
 * Retrieves all attestations for a sponsor (across all sponsorships) with pagination.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { AttestationFilterOptions, AttestationSortOptions } from '@/domain/sponsorship/repositories/attestation-repository'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository'
import type { IUserRepository } from '@/domain/user/repositories'
// PaginatedAttestationsDTO unused - kept for future reference
// import type { PaginatedAttestationsDTO } from '../dto'
import type { SponsorAttestationSummaryDTO } from '../dto/sponsor-attestation-dto'
import { mapAttestationToSummaryDTO } from './mappers'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

/**
 * Paginated result for sponsor attestations
 */
export interface PaginatedSponsorAttestationsDTO {
  attestations: SponsorAttestationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Query to get all attestations for a sponsor
 */
export class GetSponsorAttestationsQuery extends BaseQuery<PaginatedSponsorAttestationsDTO> {
  readonly queryType = 'sponsorship.getSponsorAttestations'

  constructor(
    readonly sponsorId: string,
    readonly filters?: AttestationFilterOptions,
    readonly sort?: AttestationSortOptions,
    readonly page?: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorAttestationsQuery
 */
export class GetSponsorAttestationsHandler
  implements IQueryHandler<GetSponsorAttestationsQuery, PaginatedSponsorAttestationsDTO>
{
  readonly handlesQuery = 'sponsorship.getSponsorAttestations'

  constructor(
    private readonly repository: IAttestationRepository,
    private readonly documentRepository?: IDocumentRepository,
    private readonly userRepository?: IUserRepository
  ) {}

  async execute(
    query: GetSponsorAttestationsQuery
  ): Promise<Result<PaginatedSponsorAttestationsDTO, ApplicationError>> {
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

    // 2. Get attestations from repository
    const result = await this.repository.findBySponsorId(sponsorIdResult.value.value, {
      filters: query.filters,
      sort: query.sort ?? { field: 'createdAt', direction: 'desc' },
      page: query.page,
      limit: query.limit,
    })

    // 3. Get unique document IDs and student IDs for enrichment
    const documentIds = [...new Set(result.attestations.map(a => a.documentId))]
    const studentIds = [...new Set(result.attestations.map(a => a.studentId.value))]

    // 4. Fetch documents and students if repositories are available
    const documentMap = new Map<string, { name: string; type: DocumentTypeValue }>()
    const studentMap = new Map<string, { name: string; email: string }>()

    if (this.documentRepository && this.userRepository) {
      // Fetch documents in parallel
      const documentPromises = documentIds.map(async (docId) => {
        const docIdResult = DocumentId.create(docId)
        if (!Result.isOk(docIdResult)) return null
        const docResult = await this.documentRepository!.findById(docIdResult.value)
        if (!Result.isOk(docResult)) return null
        const doc = docResult.value
        return {
          id: docId,
          name: doc.name || doc.currentVersion.fileName || 'Unknown Document',
          type: doc.documentType.value,
        }
      })

      // Fetch students in parallel
      const studentPromises = studentIds.map(async (studentId) => {
        const userIdResult = UserId.create(studentId)
        if (!Result.isOk(userIdResult)) return null
        const userResult = await this.userRepository!.findById(userIdResult.value)
        if (!Result.isOk(userResult)) return null
        const user = userResult.value
        const profile = user.profile
        return {
          id: studentId,
          name:
            (profile?.firstName && profile?.lastName
              ? `${profile.firstName} ${profile.lastName}`.trim()
              : profile?.firstName) || 'Unknown Student',
          email: user.email?.value || '',
        }
      })

      const documentResults = await Promise.all(documentPromises)
      const studentResults = await Promise.all(studentPromises)

      documentResults.forEach((r) => {
        if (r) documentMap.set(r.id, { name: r.name, type: r.type })
      })

      studentResults.forEach((r) => {
        if (r) studentMap.set(r.id, { name: r.name, email: r.email })
      })
    }

    // 5. Map to enhanced DTOs with document and student info
    const enhancedAttestations: SponsorAttestationSummaryDTO[] = result.attestations.map((attestation) => {
      const summary = mapAttestationToSummaryDTO(attestation)
      const document = documentMap.get(attestation.documentId) || {
        name: 'Unknown Document',
        type: 'other' as DocumentTypeValue,
      }
      const student = studentMap.get(attestation.studentId.value) || {
        name: 'Unknown Student',
        email: '',
      }

      return {
        ...summary,
        documentTitle: document.name,
        documentType: document.type,
        studentId: attestation.studentId.value,
        studentName: student.name,
        studentEmail: student.email,
      }
    })

    return Result.ok({
      attestations: enhancedAttestations,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}

