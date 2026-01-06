/**
 * Platform Settings Repository (Supabase Implementation)
 *
 * Implements IPlatformSettingsRepository using Supabase as the data store.
 */

import { Result } from '@/domain/shared/types'
import { GenericDomainError, ErrorCodes } from '@/domain/shared/errors'
import {
  type IPlatformSettingsRepository,
  PlatformSettings,
} from '@/domain/platform'
import type { SettingsCategory } from '@/domain/platform/aggregates/platform-settings'
import {
  mapRowsToAggregate,
  mapAggregateToRows,
  type PlatformSettingsRow,
} from '../mappers/platform-settings-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const PLATFORM_SETTINGS_TABLE = 'platform_settings'

/**
 * Supabase implementation of Platform Settings Repository
 */
export class PlatformSettingsSupabaseRepository
  extends BaseSupabaseRepository<PlatformSettings>
  implements IPlatformSettingsRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findByCategory(
    category: SettingsCategory
  ): Promise<Result<Map<string, unknown>, GenericDomainError>> {
    try {
      const { data, error } = await (this.client as any)
        .from(PLATFORM_SETTINGS_TABLE)
        .select('*')
        .eq('category', category)

      if (error) {
        this.handleError(error, 'findByCategory')
      }

      if (!data || data.length === 0) {
        return Result.ok(new Map())
      }

      // Find the config row for this category
      const configRow = (data as any[]).find((row: any) => row.key === 'config')
      if (!configRow || !configRow.value) {
        return Result.ok(new Map())
      }

      const configValue = configRow.value as Record<string, unknown>
      const map = new Map<string, unknown>()
      for (const [key, value] of Object.entries(configValue)) {
        map.set(key, value)
      }

      return Result.ok(map)
    } catch (error) {
      return Result.fail(
        new GenericDomainError(
          ErrorCodes.DATABASE_ERROR,
          `Failed to find settings by category: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async findByKey(
    category: SettingsCategory,
    key: string
  ): Promise<Result<unknown, GenericDomainError>> {
    try {
      const { data, error } = await (this.client as any)
        .from(PLATFORM_SETTINGS_TABLE)
        .select('*')
        .eq('category', category)
        .eq('key', 'config')
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return Result.fail(
            new GenericDomainError(ErrorCodes.NOT_FOUND, `Settings not found for category: ${category}`)
          )
        }
        this.handleError(error, 'findByKey')
      }

      if (!data || !(data as any).value) {
        return Result.fail(
          new GenericDomainError(ErrorCodes.NOT_FOUND, `Settings not found for category: ${category}`)
        )
      }

      const configValue = (data as any).value as Record<string, unknown>
      const value = configValue[key]

      return Result.ok(value)
    } catch (error) {
      return Result.fail(
        new GenericDomainError(
          ErrorCodes.DATABASE_ERROR,
          `Failed to find setting by key: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async findAll(): Promise<
    Result<Map<SettingsCategory, Map<string, unknown>>, GenericDomainError>
  > {
    try {
      const { data, error } = await (this.client as any)
        .from(PLATFORM_SETTINGS_TABLE)
        .select('*')
        .eq('key', 'config')

      if (error) {
        this.handleError(error, 'findAll')
      }

      const result = new Map<SettingsCategory, Map<string, unknown>>()

      if (!data || data.length === 0) {
        return Result.ok(result)
      }

      for (const row of data as any[]) {
        const category = row.category as SettingsCategory
        const configValue = row.value as Record<string, unknown>
        const map = new Map<string, unknown>()
        for (const [key, value] of Object.entries(configValue)) {
          map.set(key, value)
        }
        result.set(category, map)
      }

      return Result.ok(result)
    } catch (error) {
      return Result.fail(
        new GenericDomainError(
          ErrorCodes.DATABASE_ERROR,
          `Failed to find all settings: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async save(
    settings: PlatformSettings
  ): Promise<Result<void, GenericDomainError>> {
    try {
      // Get existing row IDs to preserve them
      const { data: existingRows } = await (this.client as any)
        .from(PLATFORM_SETTINGS_TABLE)
        .select('id, category')
        .eq('key', 'config')

      const existingRowIds = new Map<SettingsCategory, string>()
      if (existingRows) {
        for (const row of existingRows) {
          existingRowIds.set(row.category as SettingsCategory, row.id)
        }
      }

      // Map aggregate to rows
      const updatedBy = settings.updatedBy || 'system'
      const rows = mapAggregateToRows(settings, updatedBy, existingRowIds)

      // Upsert each row
      for (const row of rows) {
        const { error } = await (this.client as any)
          .from(PLATFORM_SETTINGS_TABLE)
          .upsert(
            {
              id: row.id,
              category: row.category,
              key: row.key,
              value: row.value,
              description: row.description,
              is_sensitive: row.is_sensitive,
              updated_by: row.updated_by,
            },
            {
              onConflict: 'category,key',
            }
          )

        if (error) {
          this.handleError(error, 'save')
        }
      }

      // Dispatch domain events
      await this.dispatchEvents(settings)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new GenericDomainError(
          ErrorCodes.DATABASE_ERROR,
          `Failed to save settings: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async load(): Promise<Result<PlatformSettings, GenericDomainError>> {
    try {
      const { data, error } = await (this.client as any)
        .from(PLATFORM_SETTINGS_TABLE)
        .select('*')
        .eq('key', 'config')

      if (error) {
        this.handleError(error, 'load')
      }

      if (!data || data.length === 0) {
        // Return empty settings aggregate
        const createResult = PlatformSettings.create()
        if (Result.isErr(createResult)) {
          return Result.fail(
            new GenericDomainError(
              ErrorCodes.INTERNAL_ERROR,
              `Failed to create settings aggregate: ${createResult.error.message}`
            )
          )
        }
        return Result.ok(createResult.value)
      }

      const rows = data as unknown as PlatformSettingsRow[]
      const aggregateResult = mapRowsToAggregate(rows)

      if (Result.isErr(aggregateResult)) {
        return Result.fail(
          new GenericDomainError(
            ErrorCodes.VALIDATION_ERROR,
            `Failed to map settings: ${aggregateResult.error.message}`
          )
        )
      }

      return Result.ok(aggregateResult.value)
    } catch (error) {
      return Result.fail(
        new GenericDomainError(
          ErrorCodes.DATABASE_ERROR,
          `Failed to load settings: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}

