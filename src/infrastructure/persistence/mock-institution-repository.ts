// src/infrastructure/persistence/mock-institution-repository.ts

import type { IInstitutionRepository } from '@/domain/institution/repositories/institution-repository';
import { Institution } from '@/domain/institution/aggregates/institution';
import type { EntityId } from '@/domain/shared/entities/entity';

export class MockInstitutionRepository implements IInstitutionRepository {
  private institutions: Institution[];

  constructor() {
    this.institutions = Institution.generateMockInstitutions();
  }

  async findById(id: EntityId): Promise<Institution | null> {
    // Simulate async operation
    await new Promise(resolve => setTimeout(resolve, 100));
    return this.institutions.find(inst => inst.id.equals(id)) || null;
  }

  async findByHostname(hostname: string): Promise<Institution | null> {
    // Simulate async operation
    await new Promise(resolve => setTimeout(resolve, 100));
    return this.institutions.find(inst => inst.hostname === hostname) || null;
  }

  async save(institution: Institution): Promise<void> {
    // Simulate async operation
    await new Promise(resolve => setTimeout(resolve, 100));
    const index = this.institutions.findIndex(inst => inst.id.equals(institution.id));
    if (index > -1) {
      this.institutions[index] = institution;
    } else {
      this.institutions.push(institution);
    }
  }
}
