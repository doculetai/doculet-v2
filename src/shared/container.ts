// src/shared/container.ts

import { Container } from 'inversify';
import { TYPES } from './types';
import type { IInstitutionRepository } from '@/domain/institution/repositories/institution-repository';
import { MockInstitutionRepository } from '@/infrastructure/persistence/mock-institution-repository';
import { GetInstitutionThemeByHostnameHandler } from '@/application/institution/queries/get-institution-theme-by-hostname';
import type { IQueryHandler, IQuery } from '@/application/shared/cqrs';
// Mediator import removed - using local LocalMediator class instead

const container = new Container();

import { SupabaseInstitutionRepository } from '@/infrastructure/persistence/supabase/repositories/supabase-institution-repository';

// Container already declared above

// Bind Repositories conditionally
if (process.env.NODE_ENV === 'production') {
  container.bind<IInstitutionRepository>(TYPES.IInstitutionRepository).to(SupabaseInstitutionRepository).inSingletonScope();
} else {
  container.bind<IInstitutionRepository>(TYPES.IInstitutionRepository).to(MockInstitutionRepository).inSingletonScope();
}

// ... (rest of the file)


// Bind Query Handlers
// eslint-disable-next-line @typescript-eslint/no-explicit-any
container.bind<IQueryHandler<any, any>>(TYPES.GetInstitutionThemeByHostnameHandler).toDynamicValue(() => {
  const repo = container.get<IInstitutionRepository>(TYPES.IInstitutionRepository);
  return new GetInstitutionThemeByHostnameHandler(repo);
}).inSingletonScope();

// A simple mediator instance that can resolve handlers from the container
class LocalMediator {
  async query<TQuery extends IQuery<TResult>, TResult>(query: TQuery): Promise<TResult> {
    // In a real app, this would dynamically resolve the correct handler based on query.queryType
    // For this specific use case, we'll directly get the GetInstitutionThemeByHostnameHandler
    if (query.queryType === 'institution.getThemeByHostname') {
      const handler = container.get<GetInstitutionThemeByHostnameHandler>(TYPES.GetInstitutionThemeByHostnameHandler);
      // Need to cast to bypass TS errors as the actual type is more specific
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await handler.execute(query as any);
      if (result.isErr()) {
        throw result.error;
      }
      return result.value as TResult;
    }
    throw new Error(`No handler found for query type: ${query.queryType}`);
  }
}

// Export a singleton instance of the mediator for use throughout the application
const localMediatorInstance = new LocalMediator();

export { container, localMediatorInstance };
