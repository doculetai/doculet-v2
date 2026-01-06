/**
 * Program Repository (Supabase Implementation)
 *
 * Implements IProgramRepository using Supabase as the data store.
 */

import { Program } from '@/domain/university/entities/program'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import type { ProgramTypeValue } from '@/domain/university/value-objects/program-type'
import type {
  IProgramRepository,
  ProgramFilterOptions,
  ProgramSortOptions,
  PaginatedPrograms,
} from '@/domain/university/repositories/program-repository'
import { Result } from '@/domain/shared/types'
import { ProgramNotFoundError, ProgramPersistenceError } from '@/domain/university/repositories/program-repository'
import { ProgramMapper, type ProgramPersistenceData } from '../mappers/program-mapper'
import { SimpleSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'programs'

export class ProgramSupabaseRepository
  extends SimpleSupabaseRepository
  implements IProgramRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: ProgramId): Promise<Result<Program, ProgramNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new ProgramNotFoundError(id.value))
    }

    const program = ProgramMapper.toDomain(data as unknown as ProgramPersistenceData)
    if (!program) {
      return Result.fail(new ProgramNotFoundError(id.value))
    }

    return Result.ok(program)
  }

  async findByCode(
    universityId: UniversityId,
    code: string
  ): Promise<Result<Program, ProgramNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('university_id', universityId.value)
      .eq('code', code)
      .single()

    if (error || !data) {
      return Result.fail(new ProgramNotFoundError(code))
    }

    const program = ProgramMapper.toDomain(data as unknown as ProgramPersistenceData)
    if (!program) {
      return Result.fail(new ProgramNotFoundError(code))
    }

    return Result.ok(program)
  }

  async findByUniversityId(
    universityId: UniversityId,
    options?: {
      filters?: ProgramFilterOptions
      sort?: ProgramSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedPrograms> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('university_id', universityId.value)

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('name', { ascending: true })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByUniversityId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const programs = (data ?? [])
      .map((row) => ProgramMapper.toDomain(row as unknown as ProgramPersistenceData))
      .filter((p): p is Program => p !== null)

    return {
      programs,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + programs.length,
    }
  }

  async findActiveByIntake(
    intake: string,
    options?: {
      universityId?: UniversityId
      type?: ProgramTypeValue
      limit?: number
    }
  ): Promise<Program[]> {
    // Parse intake string (e.g., "fall-2026")
    const parts = intake.split('-')
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      console.error('Invalid intake format:', intake)
      return []
    }

    const intakeJson = { season: parts[0], year: parseInt(parts[1]) }

    let builder = this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('is_active', true)
      // Search for programs that have this intake in their available_intakes array
      .contains('available_intakes', [intakeJson])

    if (options?.universityId) {
      builder = builder.eq('university_id', options.universityId.value)
    }
    if (options?.type) {
      builder = builder.eq('type', options.type)
    }

    builder = builder.order('name', { ascending: true })

    if (options?.limit) {
      builder = builder.limit(options.limit)
    }

    const { data, error } = await builder

    if (error) {
      console.error('findActiveByIntake error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => ProgramMapper.toDomain(row as unknown as ProgramPersistenceData))
      .filter((p): p is Program => p !== null)
  }

  async search(
    query: string,
    options?: {
      filters?: ProgramFilterOptions
      sort?: ProgramSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedPrograms> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    // Search across name, code, and department
    const searchPattern = `%${query}%`

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .or(`name.ilike.${searchPattern},code.ilike.${searchPattern},department.ilike.${searchPattern}`)

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('name', { ascending: true })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('search error:', error)
      return this.emptyPaginated(page, limit)
    }

    const programs = (data ?? [])
      .map((row) => ProgramMapper.toDomain(row as unknown as ProgramPersistenceData))
      .filter((p): p is Program => p !== null)

    return {
      programs,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + programs.length,
    }
  }

  async exists(id: ProgramId): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('id', id.value)

    if (error) {
      console.error('exists error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async isCodeUnique(universityId: UniversityId, code: string, excludeId?: ProgramId): Promise<boolean> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('university_id', universityId.value)
      .eq('code', code)

    if (excludeId) {
      builder = builder.neq('id', excludeId.value)
    }

    const { count, error } = await builder

    if (error) {
      console.error('isCodeUnique error:', error)
      return false
    }

    return (count ?? 0) === 0
  }

  async save(program: Program): Promise<Result<void, ProgramPersistenceError>> {
    const insertData = ProgramMapper.toInsert(program)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save program error:', error)
      return Result.fail(new ProgramPersistenceError(`Failed to save: ${error.message}`))
    }

    // Program is an entity, not an aggregate, so no domain events to dispatch
    return Result.ok(undefined)
  }

  async update(program: Program): Promise<Result<void, ProgramPersistenceError>> {
    const updateData = ProgramMapper.toUpdate(program)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', program.id.value)
      .eq('version', program.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update program error:', error)
      return Result.fail(new ProgramPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new ProgramPersistenceError(
          'Program was modified by another operation. Please refresh and try again.'
        )
      )
    }

    // Program is an entity, not an aggregate, so no domain events to dispatch
    return Result.ok(undefined)
  }

  async delete(id: ProgramId): Promise<Result<void, ProgramPersistenceError>> {
    // Soft delete by setting is_active to false
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('id', id.value)

    if (error) {
      console.error('delete program error:', error)
      return Result.fail(new ProgramPersistenceError(`Failed to delete: ${error.message}`))
    }

    return Result.ok(undefined)
  }

  async countByUniversity(universityId: UniversityId, filters?: ProgramFilterOptions): Promise<number> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('university_id', universityId.value)

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('countByUniversity error:', error)
      return 0
    }

    return count ?? 0
  }

  async getDepartments(universityId: UniversityId): Promise<string[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('department')
      .eq('university_id', universityId.value)
      .eq('is_active', true)

    if (error) {
      console.error('getDepartments error:', error)
      return []
    }

    // Extract unique departments
    const departments = new Set<string>()
    for (const row of data ?? []) {
      if (row.department) {
        departments.add(row.department)
      }
    }

    return Array.from(departments).sort()
  }

  async getProgramTypes(universityId: UniversityId): Promise<ProgramTypeValue[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('type')
      .eq('university_id', universityId.value)
      .eq('is_active', true)

    if (error) {
      console.error('getProgramTypes error:', error)
      return []
    }

    // Extract unique types
    const types = new Set<ProgramTypeValue>()
    for (const row of data ?? []) {
      if (row.type) {
        types.add(row.type as ProgramTypeValue)
      }
    }

    return Array.from(types)
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: ProgramFilterOptions): any {
    if (filters.universityId) {
      query = query.eq('university_id', filters.universityId)
    }
    if (filters.type) {
      if (Array.isArray(filters.type)) {
        query = query.in('type', filters.type)
      } else {
        query = query.eq('type', filters.type)
      }
    }
    if (filters.department) {
      query = query.eq('department', filters.department)
    }
    if (filters.isActive !== undefined) {
      query = query.eq('is_active', filters.isActive)
    }
    if (filters.hasIntake) {
      const parts = filters.hasIntake.split('-')
      if (parts.length === 2 && parts[0] && parts[1]) {
        const intakeJson = { season: parts[0], year: parseInt(parts[1]) }
        query = query.contains('available_intakes', [intakeJson])
      }
    }
    if (filters.searchQuery) {
      const searchPattern = `%${filters.searchQuery}%`
      query = query.or(`name.ilike.${searchPattern},code.ilike.${searchPattern},department.ilike.${searchPattern}`)
    }
    return query
  }

  private mapSortField(field: 'name' | 'code' | 'department' | 'createdAt' | 'tuition'): string {
    const fieldMap: Record<string, string> = {
      name: 'name',
      code: 'code',
      department: 'department',
      createdAt: 'created_at',
      tuition: 'funding_requirement->tuitionCents',
    }
    return fieldMap[field] || 'name'
  }

  private emptyPaginated(page: number, limit: number): PaginatedPrograms {
    return { programs: [], total: 0, page, limit, hasMore: false }
  }
}
