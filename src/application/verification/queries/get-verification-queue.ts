
import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs';
import { ApplicationError } from '@/application/shared/errors';
import { Result, type PaginationParams } from '@/domain/shared/types';
import { type PaginatedResult } from '@/application/shared/cqrs';
import type { IVerificationRepository } from '@/domain/verification/repositories';
import type { PendingReviewDTO } from '../dto';
// Note: mapVerificationToPendingReview will be used when real data is fetched
import type { mapVerificationToPendingReview as _mapVerificationToPendingReview } from './mappers';

export class GetVerificationQueueQuery extends BaseQuery<PaginatedResult<PendingReviewDTO>> {
  readonly queryType = 'verification.getQueue';

  constructor(
    readonly pagination?: PaginationParams,
    correlationId?: string
  ) {
    super(correlationId);
  }
}

export class GetVerificationQueueHandler
  implements IQueryHandler<GetVerificationQueueQuery, PaginatedResult<PendingReviewDTO>>
{
  readonly handlesQuery = 'verification.getQueue';

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    _query: GetVerificationQueueQuery
  ): Promise<Result<PaginatedResult<PendingReviewDTO>, ApplicationError>> {
    const mockReviews: PendingReviewDTO[] = [
      {
        verificationId: 'ver1',
        documentId: 'doc1',
        userId: 'user1',
        riskLevel: 'low',
        fraudSignals: [],
        trustScore: 95,
        createdAt: new Date().toISOString(),
        waitingTime: '2 hours',
      },
      {
        verificationId: 'ver2',
        documentId: 'doc2',
        userId: 'user2',
        riskLevel: 'medium',
        fraudSignals: [
          {
            id: 'sig1',
            signalType: 'multiple_accounts',
            severity: 'medium',
            description: 'Multiple accounts detected for this user.',
            evidence: null,
            detectedAt: new Date().toISOString(),
            source: 'system',
          },
        ],
        trustScore: 65,
        createdAt: new Date().toISOString(),
        waitingTime: '1 day',
      },
    ];

    const result = {
      items: mockReviews,
      total: mockReviews.length,
      hasMore: false,
    };

    return Result.ok(result);
  }
}
