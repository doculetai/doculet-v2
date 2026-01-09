// src/infrastructure/persistence/supabase/repositories/supabase-institution-repository.ts

import { createClient } from '@/lib/supabase/server'; // Using server client for backend operations
import { IInstitutionRepository } from '@/domain/institution/repositories/institution-repository';
import { Institution } from '@/domain/institution/aggregates/institution';
import { InstitutionMapper } from '../mappers/institution-mapper';
import { EntityId } from '@/domain/shared/entities/entity';

export class SupabaseInstitutionRepository implements IInstitutionRepository {
  private supabase = createClient();

  async findById(id: EntityId): Promise<Institution | null> {
    const { data, error } = await this.supabase
      .from('institutions')
      .select('*')
      .eq('id', id.toString())
      .single();

    if (error) {
      console.error('Error fetching institution by id:', error);
      return null;
    }
    if (!data) return null;

    return InstitutionMapper.toDomain(data);
  }

  async findByHostname(hostname: string): Promise<Institution | null> {
    const { data, error } = await this.supabase
      .from('institutions')
      .select('*')
      .eq('hostname', hostname)
      .single();

    if (error) {
      console.error('Error fetching institution by hostname:', error);
      // For a real app, you might want to handle different errors differently
      // e.g., if no row is found, it's not a system error.
      // Supabase's `single()` will error if more than one row is found, which is good.
      return null;
    }
    if (!data) return null;
    
    return InstitutionMapper.toDomain(data);
  }

  async save(institution: Institution): Promise<void> {
    const persistenceData = InstitutionMapper.toPersistence(institution);
    
    const { error } = await this.supabase
      .from('institutions')
      .upsert(persistenceData); // Upsert is useful for both create and update

    if (error) {
      console.error('Error saving institution:', error);
      // Here you would typically throw a domain-specific exception
      throw new Error('Failed to save institution.');
    }
  }
}
