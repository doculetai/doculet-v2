/**
 * Get Student Sponsors Query
 *
 * Retrieves all sponsors associated with a student, including their
 * sponsorship details and commitment information.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISponsorshipRepository, SponsorshipFilterOptions, SponsorshipSortOptions } from '@/domain/sponsorship/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type { SponsorshipsOverviewDTO, SponsorSummaryDTO } from '../dto'
import { toSponsorshipsOverviewDTO } from './mappers'
import { formatCurrency } from '../dto'
import type { SponsorshipStatusType } from '@/domain/sponsorship/value-objects/sponsorship-status'

/**
 * Filter options for student sponsors
 */
export interface GetStudentSponsorsFilters {
  status?: SponsorshipStatusType | SponsorshipStatusType[]
  hasCommitment?: boolean
}

/**
 * Sort options for student sponsors
 */
export interface GetStudentSponsorsSort {
  field: 'createdAt' | 'updatedAt' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Result type including both overview and paginated list
 */
export interface StudentSponsorsResult {
  overview: SponsorshipsOverviewDTO
  sponsors: SponsorSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Query to get a student's sponsors
 */
export class GetStudentSponsorsQuery extends BaseQuery<StudentSponsorsResult> {
  readonly queryType = 'student.getSponsors'

  constructor(
    readonly studentId: string,
    readonly filters?: GetStudentSponsorsFilters,
    readonly sort?: GetStudentSponsorsSort,
    readonly page: number = 1,
    readonly limit: number = 20,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetStudentSponsorsQuery
 */
export class GetStudentSponsorsHandler
  implements IQueryHandler<GetStudentSponsorsQuery, StudentSponsorsResult>
{
  readonly handlesQuery = 'student.getSponsors'

  constructor(
    private readonly sponsorshipRepository: ISponsorshipRepository,
    private readonly userRepository?: IUserRepository
  ) {}

  async execute(
    query: GetStudentSponsorsQuery
  ): Promise<Result<StudentSponsorsResult, ApplicationError>> {
    // 1. Validate student ID
    if (!query.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID is required'
        )
      )
    }

    // 2. Build filter options
    const filters: SponsorshipFilterOptions = {
      studentId: query.studentId,
    }
    if (query.filters?.status) {
      filters.status = query.filters.status
    }
    if (query.filters?.hasCommitment !== undefined) {
      filters.hasCommitment = query.filters.hasCommitment
    }

    // 3. Build sort options
    const sort: SponsorshipSortOptions = query.sort ?? {
      field: 'createdAt',
      direction: 'desc',
    }

    // 4. Fetch sponsorships
    const result = await this.sponsorshipRepository.findByStudentId(query.studentId, {
      filters,
      sort,
      page: query.page,
      limit: query.limit,
    })

    // 5. Fetch sponsor user details if repository available
    const sponsorsData = await Promise.all(
      result.sponsorships.map(async (sponsorship) => {
        let sponsorName = ''
        let sponsorEmail = ''
        let sponsorAvatar: string | null = null

        if (this.userRepository) {
          try {
            const { UserId } = await import('@/domain/user/value-objects')
            const userIdResult = UserId.create(sponsorship.sponsorId.value)
            if (Result.isOk(userIdResult)) {
              const userResult = await this.userRepository.findById(userIdResult.value)
              if (Result.isOk(userResult)) {
                const user = userResult.value
                sponsorName = user.fullName
                sponsorEmail = user.email.value
                sponsorAvatar = user.profile.avatar ?? null
              }
            }
          } catch {
            // Continue without sponsor details
          }
        }

        return {
          id: sponsorship.id.value,
          sponsorId: sponsorship.sponsorId.value,
          sponsorName,
          sponsorEmail,
          sponsorAvatar,
          relationship: sponsorship.relationship.value,
          status: sponsorship.status.value,
          commitmentCents: sponsorship.commitment?.amountCents ?? null,
          commitmentPeriod: sponsorship.commitment?.period ?? null,
          isKycVerified: false, // Would need to check sponsor's KYC status
          hasActiveAttestation: false, // Would need to check attestations
          lastAttestationAt: null as Date | null,
          createdAt: sponsorship.auditInfo.createdAt,
        }
      })
    )

    // 6. Build overview
    const overview = toSponsorshipsOverviewDTO({
      sponsorships: sponsorsData,
      pendingInvitations: 0, // Would need invitation repository
    })

    // 7. Map to sponsor summaries
    const sponsors = sponsorsData.map((s) => mapToSponsorSummary(s))

    return Result.ok({
      overview,
      sponsors,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}

/**
 * Map sponsorship data to SponsorSummaryDTO
 */
function mapToSponsorSummary(data: {
  id: string
  sponsorId: string
  sponsorName: string
  sponsorEmail: string
  sponsorAvatar: string | null
  relationship: string
  status: string
  commitmentCents: number | null
  commitmentPeriod: string | null
  isKycVerified: boolean
  hasActiveAttestation: boolean
  lastAttestationAt: Date | null
  createdAt: Date
}): SponsorSummaryDTO {
  const statusLabels: Record<string, string> = {
    pending: 'Pending',
    accepted: 'Active',
    declined: 'Declined',
    revoked: 'Terminated',
  }
  const statusColors: Record<string, 'green' | 'yellow' | 'red' | 'gray' | 'blue' | 'orange' | 'purple'> = {
    pending: 'yellow',
    accepted: 'green',
    declined: 'gray',
    revoked: 'red',
  }
  const periodLabels: Record<string, string> = {
    one_time: 'One-time',
    monthly: 'Monthly',
    semester: 'Per Semester',
    annual: 'Annually',
  }

  return {
    id: data.id,
    sponsorId: data.sponsorId,
    name: data.sponsorName,
    email: data.sponsorEmail,
    avatar: data.sponsorAvatar,
    relationship: data.relationship,
    relationshipLabel: data.relationship,
    status: data.status,
    statusLabel: statusLabels[data.status] ?? data.status,
    statusColor: statusColors[data.status] ?? 'gray',
    commitmentCents: data.commitmentCents,
    commitmentFormatted: data.commitmentCents ? formatCurrency(data.commitmentCents, 'NGN') : null,
    commitmentPeriod: data.commitmentPeriod,
    commitmentPeriodLabel: data.commitmentPeriod ? periodLabels[data.commitmentPeriod] ?? data.commitmentPeriod : null,
    isKycVerified: data.isKycVerified,
    hasActiveAttestation: data.hasActiveAttestation,
    lastAttestationAt: data.lastAttestationAt?.toISOString() ?? null,
    sponsorshipCreatedAt: data.createdAt.toISOString(),
  }
}
