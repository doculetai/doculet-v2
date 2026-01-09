
import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs';
import { ApplicationError } from '@/application/shared/errors';
import { Result } from '@/domain/shared/types';
import type {
  IApplicationRepository,
} from '@/domain/university/repositories/application-repository';
import type { ApplicationSummaryDTO, PaginatedApplicationsDTO } from '../dto';
import type { ApplicationStatusType } from '@/domain/university/value-objects/application-status';

export interface GetApplicationsFilters {
  status?: ApplicationStatusType | ApplicationStatusType[];
  universityId?: string;
  submittedAfter?: Date;
  submittedBefore?: Date;
  hasDocuments?: boolean;
}

export interface GetApplicationsSort {
  field: 'createdAt' | 'submittedAt' | 'status';
  direction: 'asc' | 'desc';
}

export class GetApplicationsQuery extends BaseQuery<PaginatedApplicationsDTO> {
  readonly queryType = 'university.getApplications';

  constructor(
    readonly requesterId: string,
    readonly filters?: GetApplicationsFilters,
    readonly sort?: GetApplicationsSort,
    readonly page: number = 1,
    readonly limit: number = 20,
    correlationId?: string
  ) {
    super(correlationId);
  }
}

export class GetApplicationsHandler
  implements IQueryHandler<GetApplicationsQuery, PaginatedApplicationsDTO>
{
  readonly handlesQuery = 'university.getApplications';

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    _query: GetApplicationsQuery
  ): Promise<Result<PaginatedApplicationsDTO, ApplicationError>> {
    const mockApplications: ApplicationSummaryDTO[] = [
      {
        id: 'app1',
        studentId: 'student1',
        universityId: 'uni1',
        programId: 'prog1',
        intake: {
          season: 'fall',
          year: 2024,
          label: 'Fall 2024',
          key: 'fall-2024',
        },
        status: 'submitted',
        statusLabel: 'Submitted',
        statusColor: 'yellow',
        documentCount: 3,
        fundingProgress: 0,
        submittedAt: new Date().toISOString(),
        decidedAt: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'app2',
        studentId: 'student2',
        universityId: 'uni1',
        programId: 'prog2',
        intake: {
          season: 'spring',
          year: 2024,
          label: 'Spring 2024',
          key: 'spring-2024',
        },
        status: 'accepted',
        statusLabel: 'Accepted',
        statusColor: 'green',
        documentCount: 5,
        fundingProgress: 100,
        submittedAt: new Date().toISOString(),
        decidedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
    ];

    const result = {
      applications: mockApplications,
      total: mockApplications.length,
      page: 1,
      limit: 20,
      hasMore: false,
    };

    return Result.ok(result);
  }
}
