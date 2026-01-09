
import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs';
import { ApplicationError } from '@/application/shared/errors';
import { Result } from '@/domain/shared/types';
import type { UniversityAnalyticsDTO } from '../dto';

export class GetUniversityAnalyticsQuery extends BaseQuery<UniversityAnalyticsDTO> {
  readonly queryType = 'university.getAnalytics';

  constructor(
    readonly universityId: string,
    correlationId?: string
  ) {
    super(correlationId);
  }
}

export class GetUniversityAnalyticsHandler
  implements IQueryHandler<GetUniversityAnalyticsQuery, UniversityAnalyticsDTO>
{
  readonly handlesQuery = 'university.getAnalytics';

  constructor() {}

  async execute(
    _query: GetUniversityAnalyticsQuery
  ): Promise<Result<UniversityAnalyticsDTO, ApplicationError>> {
    // Mock data for now
    const mockAnalytics: UniversityAnalyticsDTO = {
      overview: {
        totalApplications: 1234,
        applicationsChange: 15,
        verificationsCompleted: 567,
        verificationsChange: -5,
        activeStudents: 890,
        studentsChange: 2,
        pendingReviews: 45,
        pendingChange: 10,
      },
      applicationsByStatus: [
        { status: 'pending', count: 45 },
        { status: 'approved', count: 890 },
        { status: 'rejected', count: 299 },
      ],
      applicationsOverTime: [
        { date: '2023-01-01', count: 100 },
        { date: '2023-02-01', count: 120 },
        { date: '2023-03-01', count: 150 },
        { date: '2023-04-01', count: 130 },
        { date: '2023-05-01', count: 180 },
        { date: '2023-06-01', count: 200 },
      ],
      topPrograms: [
        { programId: 'prog1', programName: 'Computer Science', applicationCount: 250 },
        { programId: 'prog2', programName: 'Business Administration', applicationCount: 180 },
        { programId: 'prog3', programName: 'Mechanical Engineering', applicationCount: 120 },
      ],
      demographics: {
        byCountry: [
          { country: 'Nigeria', count: 1000 },
          { country: 'Ghana', count: 150 },
          { country: 'Kenya', count: 84 },
        ],
      },
    };

    return Result.ok(mockAnalytics);
  }
}
