// src/infrastructure/services/tenant-service.ts

import { container } from '@/shared/container';
import { TYPES } from '@/shared/types';
import type { IInstitutionRepository } from '@/domain/institution/repositories/institution-repository';
import type { InstitutionId } from '@/domain/institution/value-objects/institution-id';

export interface ITenantService {
  getInstitutionIdByHostname(hostname: string): Promise<InstitutionId | null>;
}

export class TenantService implements ITenantService {
  private readonly institutionRepository: IInstitutionRepository;

  constructor() {
    this.institutionRepository = container.get<IInstitutionRepository>(TYPES.IInstitutionRepository);
  }

  public async getInstitutionIdByHostname(hostname: string): Promise<InstitutionId | null> {
    const institution = await this.institutionRepository.findByHostname(hostname);
    if (!institution) {
      return null;
    }
    return institution.id as InstitutionId;
  }
}
