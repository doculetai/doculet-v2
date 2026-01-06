/**
 * Application Repository (Supabase Implementation)
 *
 * Implements IApplicationRepository using Supabase as the data store.
 */

import { Application } from '@/domain/university/aggregates/application'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import type { ApplicationStatusType } from '@/domain/university/value-objects/application-status'
import type {
  IApplicationRepository,
  ApplicationFilterOptions,
  ApplicationSortOptions,
  PaginatedApplications,
  ApplicationStats,
} from '@/domain/university/repositories/application-repository'
import { Result } from '@/domain/shared/types'
import { ApplicationNotFoundError, ApplicationPersistenceError } from '@/domain/university/repositories/application-repository'
import { ApplicationMapper, type ApplicationPersistenceData } from '../mappers/application-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'applications'

export class ApplicationSupabaseRepository
  extends BaseSupabaseRepository<Application>
  implements IApplicationRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: ApplicationId): Promise<Result<Application, ApplicationNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new ApplicationNotFoundError(id.value))
    }

    const application = ApplicationMapper.toDomain(data as unknown as ApplicationPersistenceData)
    if (!application) {
      return Result.fail(new ApplicationNotFoundError(id.value))
    }

    return Result.ok(application)
  }

  async findByStudentId(
    studentId: string,
    options?: {
      filters?: ApplicationFilterOptions
      sort?: ApplicationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedApplications> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('student_id', studentId)

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByStudentId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const applications = (data ?? [])
      .map((row) => ApplicationMapper.toDomain(row as unknown as ApplicationPersistenceData))
      .filter((a): a is Application => a !== null)

    return {
      applications,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + applications.length,
    }
  }

  async findByUniversityId(
    universityId: UniversityId,
    options?: {
      filters?: ApplicationFilterOptions
      sort?: ApplicationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedApplications> {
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
      builder = builder.order('submitted_at', { ascending: false, nullsFirst: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByUniversityId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const applications = (data ?? [])
      .map((row) => ApplicationMapper.toDomain(row as unknown as ApplicationPersistenceData))
      .filter((a): a is Application => a !== null)

    return {
      applications,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + applications.length,
    }
  }

  async findByProgramId(
    programId: ProgramId,
    options?: {
      filters?: ApplicationFilterOptions
      sort?: ApplicationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedApplications> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('program_id', programId.value)

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('submitted_at', { ascending: false, nullsFirst: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByProgramId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const applications = (data ?? [])
      .map((row) => ApplicationMapper.toDomain(row as unknown as ApplicationPersistenceData))
      .filter((a): a is Application => a !== null)

    return {
      applications,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + applications.length,
    }
  }

  async findPendingReview(
    universityId: UniversityId,
    limit: number = 50
  ): Promise<Application[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('university_id', universityId.value)
      .eq('status', 'submitted')
      .order('submitted_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findPendingReview error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => ApplicationMapper.toDomain(row as unknown as ApplicationPersistenceData))
      .filter((a): a is Application => a !== null)
  }

  async existsByStudentAndProgram(
    studentId: string,
    programId: ProgramId,
    intake?: string
  ): Promise<boolean> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('student_id', studentId)
      .eq('program_id', programId.value)

    if (intake) {
      // Parse intake string (e.g., "fall-2026") to season and year
      const parts = intake.split('-')
      if (parts.length === 2 && parts[0] && parts[1]) {
        builder = builder.eq('intake_season', parts[0]).eq('intake_year', parseInt(parts[1]))
      }
    }

    const { count, error } = await builder

    if (error) {
      console.error('existsByStudentAndProgram error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async exists(id: ApplicationId): Promise<boolean> {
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

  async save(application: Application): Promise<Result<void, ApplicationPersistenceError>> {
    const insertData = ApplicationMapper.toInsert(application)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save application error:', error)
      return Result.fail(new ApplicationPersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(application)
    return Result.ok(undefined)
  }

  async update(application: Application): Promise<Result<void, ApplicationPersistenceError>> {
    const updateData = ApplicationMapper.toUpdate(application)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', application.id.value)
      .eq('version', application.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update application error:', error)
      return Result.fail(new ApplicationPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new ApplicationPersistenceError(
          'Application was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(application)
    return Result.ok(undefined)
  }

  async delete(id: ApplicationId): Promise<Result<void, ApplicationPersistenceError>> {
    // Soft delete by updating status to 'withdrawn'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .update({ status: 'withdrawn', updated_at: new Date().toISOString() })
      .eq('id', id.value)

    if (error) {
      console.error('delete application error:', error)
      return Result.fail(new ApplicationPersistenceError(`Failed to delete: ${error.message}`))
    }

    return Result.ok(undefined)
  }

  async countByStudent(studentId: string, filters?: ApplicationFilterOptions): Promise<number> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('student_id', studentId)

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('countByStudent error:', error)
      return 0
    }

    return count ?? 0
  }

  async countByUniversity(universityId: UniversityId, filters?: ApplicationFilterOptions): Promise<number> {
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

  async getStatsByUniversity(universityId: UniversityId): Promise<ApplicationStats> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status, submitted_at, decided_at')
      .eq('university_id', universityId.value)

    if (error) {
      console.error('getStatsByUniversity error:', error)
      return this.emptyStats()
    }

    return this.calculateStats(data ?? [])
  }

  async getStatsByProgram(programId: ProgramId): Promise<ApplicationStats> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status, submitted_at, decided_at')
      .eq('program_id', programId.value)

    if (error) {
      console.error('getStatsByProgram error:', error)
      return this.emptyStats()
    }

    return this.calculateStats(data ?? [])
  }

  async bulkUpdateStatus(
    ids: ApplicationId[],
    status: ApplicationStatusType,
    updatedBy: string,
    reason?: string
  ): Promise<Result<number, ApplicationPersistenceError>> {
    const updateData: Record<string, unknown> = {
      status,
      updated_by: updatedBy,
      updated_at: new Date().toISOString(),
    }

    if (reason) {
      updateData.decision_reason = reason
    }

    if (['accepted', 'rejected', 'waitlisted'].includes(status)) {
      updateData.decided_at = new Date().toISOString()
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, count } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .in('id', ids.map(id => id.value))

    if (error) {
      console.error('bulkUpdateStatus error:', error)
      return Result.fail(new ApplicationPersistenceError(`Failed to bulk update: ${error.message}`))
    }

    return Result.ok(count ?? 0)
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: ApplicationFilterOptions): any {
    if (filters.studentId) {
      query = query.eq('student_id', filters.studentId)
    }
    if (filters.universityId) {
      query = query.eq('university_id', filters.universityId)
    }
    if (filters.programId) {
      query = query.eq('program_id', filters.programId)
    }
    if (filters.intake) {
      const parts = filters.intake.split('-')
      if (parts.length === 2 && parts[0] && parts[1]) {
        query = query.eq('intake_season', parts[0]).eq('intake_year', parseInt(parts[1]))
      }
    }
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }
    if (filters.submittedAfter) {
      query = query.gte('submitted_at', filters.submittedAfter.toISOString())
    }
    if (filters.submittedBefore) {
      query = query.lte('submitted_at', filters.submittedBefore.toISOString())
    }
    if (filters.hasDocuments !== undefined) {
      if (filters.hasDocuments) {
        query = query.not('attached_document_ids', 'eq', '{}')
      } else {
        query = query.eq('attached_document_ids', '{}')
      }
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'submittedAt' | 'status' | 'intake'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      submittedAt: 'submitted_at',
      status: 'status',
      intake: 'intake_year',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedApplications {
    return { applications: [], total: 0, page, limit, hasMore: false }
  }

  private emptyStats(): ApplicationStats {
    return {
      total: 0,
      byStatus: {} as Record<ApplicationStatusType, number>,
      pendingReview: 0,
      acceptanceRate: 0,
      averageProcessingDays: null,
    }
  }

  private calculateStats(rows: { status: string; submitted_at: string | null; decided_at: string | null }[]): ApplicationStats {
    const byStatus: Record<string, number> = {}
    let totalProcessingDays = 0
    let processedCount = 0

    for (const row of rows) {
      byStatus[row.status] = (byStatus[row.status] || 0) + 1

      if (row.submitted_at && row.decided_at) {
        const submitted = new Date(row.submitted_at)
        const decided = new Date(row.decided_at)
        const days = Math.ceil((decided.getTime() - submitted.getTime()) / (1000 * 60 * 60 * 24))
        totalProcessingDays += days
        processedCount++
      }
    }

    const accepted = byStatus['accepted'] || 0
    const total = rows.length
    const decidedCount = (byStatus['accepted'] || 0) + (byStatus['rejected'] || 0)

    return {
      total,
      byStatus: byStatus as Record<ApplicationStatusType, number>,
      pendingReview: byStatus['submitted'] || 0,
      acceptanceRate: decidedCount > 0 ? accepted / decidedCount : 0,
      averageProcessingDays: processedCount > 0 ? Math.round(totalProcessingDays / processedCount) : null,
    }
  }
}
