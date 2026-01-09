// src/domain/institution/repositories/institution-repository.ts

import type { Institution } from '@/domain/institution/aggregates/institution';
import type { EntityId } from '@/domain/shared/entities/entity';

export interface IInstitutionRepository {
  findById(id: EntityId): Promise<Institution | null>;
  findByHostname(hostname: string): Promise<Institution | null>;
  save(institution: Institution): Promise<void>;
  // Add other methods as needed, e.g., update, delete, findByCriteria
}
