// src/application/institution/queries/get-institution-theme-by-hostname.ts

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs';
import { ApplicationError } from '@/application/shared/errors';
import { Result } from '@/domain/shared/types';
import { Theme } from '@/domain/institution/value-objects/theme';
import type { IInstitutionRepository } from '@/domain/institution/repositories/institution-repository';
// DI container and types - commented out, using dependency injection via constructor
// import { container } from '@/shared/container';
// import { TYPES } from '@/shared/types';
// import { DomainError } from '@/domain/shared/types/result';

export class GetInstitutionThemeByHostnameQuery extends BaseQuery<Theme> {
  readonly queryType = 'institution.getThemeByHostname';

  constructor(
    readonly hostname: string,
    correlationId?: string
  ) {
    super(correlationId);
  }
}

export class GetInstitutionThemeByHostnameHandler
  implements IQueryHandler<GetInstitutionThemeByHostnameQuery, Theme>
{
  readonly handlesQuery = 'institution.getThemeByHostname';

  constructor(
    private readonly institutionRepository: IInstitutionRepository
  ) {}

  async execute(
    query: GetInstitutionThemeByHostnameQuery
  ): Promise<Result<Theme, ApplicationError>> {
    const { hostname } = query;

    const institution = await this.institutionRepository.findByHostname(hostname);

    if (!institution) {
      // Fallback to default theme if no institution is found for the hostname
      // This ensures the application always has a theme, even for unknown hosts.
      return Result.ok(Theme.createDefault());
    }

    return Result.ok(institution.theme);
  }
}

// DI registration (if using InversifyJS or similar)
// If using a simpler approach, the repository would be passed directly.
// For now, we'll assume a basic DI container or direct instantiation for simplicity
// until a full DI setup is confirmed/implemented.
