/**
 * Enrollment Repository (Supabase Implementation)
 *
 * Implements IEnrollmentRepository using Supabase as the data store.
 */

import { Enrollment } from '@/domain/university/aggregates/enrollment'
import { EnrollmentId } from '@/domain/university/value-objects/enrollment-id'
import { ApplicationId } from '@/domain/university/value-objects/application-id'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import type { EnrollmentStatusType } from '@/domain/university/value-objects/enrollment-status'
import type {
  IEnrollmentRepository,
  EnrollmentFilterOptions,
  EnrollmentSortOptions,
  PaginatedEnrollments,
  EnrollmentStats,
} from '@/domain/university/repositories/enrollment-repository'
import { Result } from '@/domain/shared/types'
import { EnrollmentNotFoundError, EnrollmentPersistenceError } from '@/domain/university/repositories/enrollment-repository'
import { EnrollmentMapper, type EnrollmentPersistenceData } from '../mappers/enrollment-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'enrollments'

export class EnrollmentSupabaseRepository
  extends BaseSupabaseRepository<Enrollment>
  implements IEnrollmentRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: EnrollmentId): Promise<Result<Enrollment, EnrollmentNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new EnrollmentNotFoundError(id.value))
    }

    const enrollment = EnrollmentMapper.toDomain(data as unknown as EnrollmentPersistenceData)
    if (!enrollment) {
      return Result.fail(new EnrollmentNotFoundError(id.value))
    }

    return Result.ok(enrollment)
  }

  async findByApplicationId(
    applicationId: ApplicationId
  ): Promise<Result<Enrollment, EnrollmentNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('application_id', applicationId.value)
      .single()

    if (error || !data) {
      return Result.fail(new EnrollmentNotFoundError(applicationId.value))
    }

    const enrollment = EnrollmentMapper.toDomain(data as unknown as EnrollmentPersistenceData)
    if (!enrollment) {
      return Result.fail(new EnrollmentNotFoundError(applicationId.value))
    }

    return Result.ok(enrollment)
  }

  async findByStudentId(
    studentId: string,
    options?: {
      filters?: EnrollmentFilterOptions
      sort?: EnrollmentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedEnrollments> {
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

    const enrollments = (data ?? [])
      .map((row) => EnrollmentMapper.toDomain(row as unknown as EnrollmentPersistenceData))
      .filter((e): e is Enrollment => e !== null)

    return {
      enrollments,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + enrollments.length,
    }
  }

  async findByUniversityId(
    universityId: UniversityId,
    options?: {
      filters?: EnrollmentFilterOptions
      sort?: EnrollmentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedEnrollments> {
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
      builder = builder.order('activated_at', { ascending: false, nullsFirst: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByUniversityId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const enrollments = (data ?? [])
      .map((row) => EnrollmentMapper.toDomain(row as unknown as EnrollmentPersistenceData))
      .filter((e): e is Enrollment => e !== null)

    return {
      enrollments,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + enrollments.length,
    }
  }

  async findByProgramId(
    programId: ProgramId,
    options?: {
      filters?: EnrollmentFilterOptions
      sort?: EnrollmentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedEnrollments> {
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
      builder = builder.order('activated_at', { ascending: false, nullsFirst: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByProgramId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const enrollments = (data ?? [])
      .map((row) => EnrollmentMapper.toDomain(row as unknown as EnrollmentPersistenceData))
      .filter((e): e is Enrollment => e !== null)

    return {
      enrollments,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + enrollments.length,
    }
  }

  async findActiveByStudentId(studentId: string): Promise<Enrollment[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('student_id', studentId)
      .eq('status', 'active')
      .order('activated_at', { ascending: false })

    if (error) {
      console.error('findActiveByStudentId error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => EnrollmentMapper.toDomain(row as unknown as EnrollmentPersistenceData))
      .filter((e): e is Enrollment => e !== null)
  }

  async findNeedingFundingVerification(
    universityId?: UniversityId,
    limit: number = 100
  ): Promise<Enrollment[]> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'active')
      .or('funding_verifications.is.null,funding_verifications.eq.[]')
      .order('activated_at', { ascending: true })
      .limit(limit)

    if (universityId) {
      builder = builder.eq('university_id', universityId.value)
    }

    const { data, error } = await builder

    if (error) {
      console.error('findNeedingFundingVerification error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => EnrollmentMapper.toDomain(row as unknown as EnrollmentPersistenceData))
      .filter((e): e is Enrollment => e !== null)
  }

  async existsByApplicationId(applicationId: ApplicationId): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('application_id', applicationId.value)

    if (error) {
      console.error('existsByApplicationId error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async exists(id: EnrollmentId): Promise<boolean> {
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

  async save(enrollment: Enrollment): Promise<Result<void, EnrollmentPersistenceError>> {
    const insertData = EnrollmentMapper.toInsert(enrollment)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save enrollment error:', error)
      return Result.fail(new EnrollmentPersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(enrollment)
    return Result.ok(undefined)
  }

  async update(enrollment: Enrollment): Promise<Result<void, EnrollmentPersistenceError>> {
    const updateData = EnrollmentMapper.toUpdate(enrollment)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', enrollment.id.value)
      .eq('version', enrollment.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update enrollment error:', error)
      return Result.fail(new EnrollmentPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new EnrollmentPersistenceError(
          'Enrollment was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(enrollment)
    return Result.ok(undefined)
  }

  async delete(id: EnrollmentId): Promise<Result<void, EnrollmentPersistenceError>> {
    // Soft delete by updating status to 'withdrawn'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .update({
        status: 'withdrawn',
        withdrawn_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', id.value)

    if (error) {
      console.error('delete enrollment error:', error)
      return Result.fail(new EnrollmentPersistenceError(`Failed to delete: ${error.message}`))
    }

    return Result.ok(undefined)
  }

  async countByStudent(studentId: string, filters?: EnrollmentFilterOptions): Promise<number> {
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

  async countByUniversity(universityId: UniversityId, filters?: EnrollmentFilterOptions): Promise<number> {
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

  async getStatsByUniversity(universityId: UniversityId): Promise<EnrollmentStats> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status')
      .eq('university_id', universityId.value)

    if (error) {
      console.error('getStatsByUniversity error:', error)
      return this.emptyStats()
    }

    return this.calculateStats(data ?? [])
  }

  async getStatsByProgram(programId: ProgramId): Promise<EnrollmentStats> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status')
      .eq('program_id', programId.value)

    if (error) {
      console.error('getStatsByProgram error:', error)
      return this.emptyStats()
    }

    return this.calculateStats(data ?? [])
  }

  async findByIntake(
    intake: string,
    options?: {
      universityId?: UniversityId
      programId?: ProgramId
      status?: EnrollmentStatusType
    }
  ): Promise<Enrollment[]> {
    // Parse intake string (e.g., "fall-2026")
    const parts = intake.split('-')
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      console.error('Invalid intake format:', intake)
      return []
    }

    let builder = this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('intake_season', parts[0])
      .eq('intake_year', parseInt(parts[1]))

    if (options?.universityId) {
      builder = builder.eq('university_id', options.universityId.value)
    }
    if (options?.programId) {
      builder = builder.eq('program_id', options.programId.value)
    }
    if (options?.status) {
      builder = builder.eq('status', options.status)
    }

    builder = builder.order('created_at', { ascending: false })

    const { data, error } = await builder

    if (error) {
      console.error('findByIntake error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => EnrollmentMapper.toDomain(row as unknown as EnrollmentPersistenceData))
      .filter((e): e is Enrollment => e !== null)
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: EnrollmentFilterOptions): any {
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
    if (filters.activatedAfter) {
      query = query.gte('activated_at', filters.activatedAfter.toISOString())
    }
    if (filters.activatedBefore) {
      query = query.lte('activated_at', filters.activatedBefore.toISOString())
    }
    if (filters.needsFundingVerification) {
      query = query.or('funding_verifications.is.null,funding_verifications.eq.[]')
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'activatedAt' | 'status' | 'intake'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      activatedAt: 'activated_at',
      status: 'status',
      intake: 'intake_year',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedEnrollments {
    return { enrollments: [], total: 0, page, limit, hasMore: false }
  }

  private emptyStats(): EnrollmentStats {
    return {
      total: 0,
      byStatus: {} as Record<EnrollmentStatusType, number>,
      activeCount: 0,
      completionRate: 0,
      withdrawalRate: 0,
    }
  }

  private calculateStats(rows: { status: string }[]): EnrollmentStats {
    const byStatus: Record<string, number> = {}

    for (const row of rows) {
      byStatus[row.status] = (byStatus[row.status] || 0) + 1
    }

    const total = rows.length
    const completed = byStatus['completed'] || 0
    const withdrawn = byStatus['withdrawn'] || 0
    const active = byStatus['active'] || 0

    // Calculate rates excluding still-active students
    const finishedCount = completed + withdrawn

    return {
      total,
      byStatus: byStatus as Record<EnrollmentStatusType, number>,
      activeCount: active,
      completionRate: finishedCount > 0 ? completed / finishedCount : 0,
      withdrawalRate: finishedCount > 0 ? withdrawn / finishedCount : 0,
    }
  }
}
