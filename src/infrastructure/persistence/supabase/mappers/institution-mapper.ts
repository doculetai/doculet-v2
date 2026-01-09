// src/infrastructure/persistence/supabase/mappers/institution-mapper.ts

import { Institution } from '@/domain/institution/aggregates/institution';
import { Theme } from '@/domain/institution/value-objects/theme';
import { EntityId } from '@/domain/shared/entities/entity';

export class InstitutionMapper {
  public static toPersistence(institution: Institution): any {
    return {
      id: institution.id.toString(),
      name: institution.name,
      type: institution.type,
      country: institution.country,
      email: institution.email,
      status: institution.status,
      hostname: institution.hostname,
      theme: { // Themes can be stored as a JSONB column in Postgres
        brandName: institution.theme.brandName,
        logoUrl: institution.theme.logoUrl,
        countryCode: institution.theme.countryCode,
        currency: institution.theme.currency,
        identityMethods: institution.theme.identityMethods,
        colors: institution.theme.colors,
      },
    };
  }

  public static toDomain(raw: any): Institution {
    const theme = Theme.create(raw.theme);
    
    const institutionProps = {
      name: raw.name,
      type: raw.type,
      country: raw.country,
      email: raw.email,
      status: raw.status,
      hostname: raw.hostname,
      theme: theme,
      // Add any other properties from the raw object
    };

    return Institution.create(institutionProps, new EntityId(raw.id));
  }
}
