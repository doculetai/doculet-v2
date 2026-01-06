/**
 * Supabase Branding Configuration Repository
 *
 * Implements IBrandingConfigRepository using Supabase as the data store.
 */

import type { IBrandingConfigRepository, BrandingConfig } from '@/domain/shared/branding/repositories/branding-config-repository'
import { BrandingContext } from '@/domain/shared/branding/value-objects/branding-context'
import { LogoSpec } from '@/domain/shared/branding/value-objects/logo-spec'
import { BrandingPlacementService } from '@/domain/shared/branding/services/branding-placement-service'
import { Result } from '@/domain/shared/types'
import { SimpleSupabaseRepository } from '../persistence/supabase/base-repository'
import { BrandingConfigMapper, type BrandingConfigPersistenceData } from './branding-config-mapper'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { SupabaseServerClient, SupabaseAdminClient } from '../persistence/supabase/client'
import { getDefaultBrandingConfig } from '@/config/branding-defaults'

const TABLE_NAME = 'branding_config'
const SCHEMA_NAME = 'doculet_v2'

/**
 * Supabase implementation of IBrandingConfigRepository
 */
export class SupabaseBrandingConfigRepository
  extends SimpleSupabaseRepository
  implements IBrandingConfigRepository
{
  private readonly placementService = new BrandingPlacementService()

  constructor(client: SupabaseServerClient | SupabaseAdminClient) {
    super(client)
  }

  async getConfig(): Promise<BrandingConfig | null> {
    // Get the first (and only) config row
    // Note: Supabase client doesn't support schema-qualified table names directly
    // Using type assertion because Supabase client types don't include doculet_v2 schema
    const { data, error } = await (this.client as SupabaseClient<Record<string, unknown>>)
      .schema(SCHEMA_NAME)
      .from(TABLE_NAME)
      .select('*')
      .maybeSingle()

    if (error) {
      this.handleError(error, 'getConfig')
    }

    if (!data) {
      // Return default config if no data
      return getDefaultBrandingConfig()
    }

    return BrandingConfigMapper.toDomain(data as unknown as BrandingConfigPersistenceData)
  }

  async saveConfig(config: BrandingConfig): Promise<void> {
    const persistenceData = BrandingConfigMapper.toPersistence(config)

    // Check if config exists
    const existing = await this.getConfig()

    if (existing) {
      // Update existing config - update all rows (should only be one)
      // Using type assertion because Supabase client types don't include doculet_v2 schema
      const { error } = await (this.client as SupabaseClient<Record<string, unknown>>)
        .schema(SCHEMA_NAME)
        .from(TABLE_NAME)
        .update(persistenceData as Record<string, unknown>)

      if (error) {
        this.handleError(error, 'saveConfig (update)')
      }
    } else {
      // Insert new config
      // Using type assertion because Supabase client types don't include doculet_v2 schema
      const { error } = await (this.client as SupabaseClient<Record<string, unknown>>)
        .schema(SCHEMA_NAME)
        .from(TABLE_NAME)
        .insert(persistenceData as Record<string, unknown>)

      if (error) {
        this.handleError(error, 'saveConfig (insert)')
      }
    }
  }

  async getLogoSpec(
    context: BrandingContext,
    location: 'header' | 'footer' | 'sidebar'
  ): Promise<LogoSpec | null> {
    const config = await this.getConfig()

    // Config will never be null (returns defaults), but TypeScript doesn't know that
    if (!config) {
      return null
    }

    // Get placement rule for this context and location
    const placementRule = this.placementService.getPlacementRule(context, location)

    // Create logo spec from placement rule
    const logoSpecResult = placementRule.getLogoSpec(config.logoBasePath)

    if (!Result.isOk(logoSpecResult)) {
      return null
    }

    return logoSpecResult.value
  }

  async getFaviconSpec() {
    const config = await this.getConfig()

    // Config will never be null (returns defaults), but TypeScript doesn't know that
    if (!config) {
      return null
    }

    return config.faviconSpec
  }
}

