/**
 * Student Repository (Supabase Implementation)
 *
 * Implements IStudentRepository using Supabase as the data store.
 * Uses the StudentMapper for aggregate ↔ row conversion.
 *
 * Note: Students are stored in the profiles table with role='student'
 * and student-specific data in the student_data JSONB column.
 */

import { Result } from '@/domain/shared/types'
import { Student } from '@/domain/student'
import { StudentId } from '@/domain/student/value-objects'
import { UserId } from '@/domain/shared/value-objects'
import type { StudentStatusType } from '@/domain/student/value-objects/student-status'
import type { AcademicLevelType } from '@/domain/student/value-objects/academic-level'
import {
  type IStudentRepository,
  type StudentFilterOptions,
  type StudentSortOptions,
  type PaginatedStudents,
  type StudentStats,
  StudentNotFoundError,
  StudentPersistenceError,
} from '@/domain/student/repositories'
import { StudentMapper, type StudentProfileRow } from '../mappers/student-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'profiles'

/**
 * Supabase implementation of Student Repository
 */
export class StudentSupabaseRepository
  extends BaseSupabaseRepository<Student>
  implements IStudentRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: StudentId): Promise<Result<Student, StudentNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .eq('role', 'student')
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new StudentNotFoundError(id.value))
      }
      this.handleError(error, 'findById')
    }

    if (!data) {
      return Result.fail(new StudentNotFoundError(id.value))
    }

    const student = StudentMapper.toDomain(data as StudentProfileRow)
    if (!student) {
      return Result.fail(new StudentNotFoundError(id.value))
    }

    return Result.ok(student)
  }

  async findByUserId(userId: UserId): Promise<Result<Student, StudentNotFoundError>> {
    // StudentId = UserId
    const studentId = StudentId.fromTrusted(userId.value)
    return this.findById(studentId)
  }

  async findMany(options?: {
    filters?: StudentFilterOptions
    sort?: StudentSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedStudents> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('role', 'student')

    // Apply filters
    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    // Apply sorting
    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    // Apply pagination
    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findMany error:', error)
      return { students: [], total: 0, page, limit, hasMore: false }
    }

    const students = ((data ?? []) as StudentProfileRow[])
      .map((row) => StudentMapper.toDomain(row))
      .filter((s): s is Student => s !== null)

    const total = count ?? 0

    return {
      students,
      total,
      page,
      limit,
      hasMore: offset + students.length < total,
    }
  }

  async findByStatus(
    status: StudentStatusType,
    options?: {
      sort?: StudentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedStudents> {
    return this.findMany({
      filters: { status },
      sort: options?.sort,
      page: options?.page,
      limit: options?.limit,
    })
  }

  async findByUniversity(
    universityId: string,
    options?: {
      sort?: StudentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedStudents> {
    return this.findMany({
      filters: { targetUniversity: universityId },
      sort: options?.sort,
      page: options?.page,
      limit: options?.limit,
    })
  }

  async exists(id: StudentId): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('id', id.value)
      .eq('role', 'student')

    if (error) {
      console.error('exists error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async existsByUserId(userId: UserId): Promise<boolean> {
    const studentId = StudentId.fromTrusted(userId.value)
    return this.exists(studentId)
  }

  async save(student: Student): Promise<Result<void, StudentPersistenceError>> {
    try {
      // For new students, we need to ensure the profile exists with role='student'
      // and set the student_data JSONB
      const studentData = StudentMapper.toInsertStudentData(student)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(TABLE_NAME) as any)
        .update({
          student_data: studentData,
          role: 'student',
          updated_at: new Date().toISOString(),
        })
        .eq('id', student.id.value)

      if (error) {
        return Result.fail(new StudentPersistenceError(`Failed to save student: ${error.message}`))
      }

      // Dispatch domain events
      await this.dispatchEvents(student)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new StudentPersistenceError(
          `Failed to save student: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async update(student: Student): Promise<Result<void, StudentPersistenceError>> {
    try {
      const updateData = StudentMapper.toUpdate(student)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
        .update(updateData)
        .eq('id', student.id.value)
        .eq('role', 'student')
        .eq('version', student.version - 1) // Optimistic locking - prevent lost updates
        .select()

      if (error) {
        return Result.fail(new StudentPersistenceError(`Failed to update student: ${error.message}`))
      }

      // Check if update affected any rows (optimistic locking failure)
      if (!updateResult || updateResult.length === 0) {
        return Result.fail(
          new StudentPersistenceError(
            'Student was modified by another operation. Please refresh and try again.'
          )
        )
      }

      // Dispatch domain events
      await this.dispatchEvents(student)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new StudentPersistenceError(
          `Failed to update student: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async delete(id: StudentId): Promise<Result<void, StudentPersistenceError>> {
    try {
      // Soft delete - update student_data.status to 'withdrawn'
      const { data: existing } = await this.client
        .from(TABLE_NAME)
        .select('student_data')
        .eq('id', id.value)
        .eq('role', 'student')
        .single()

      if (!existing) {
        return Result.fail(new StudentPersistenceError('Student not found'))
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const studentData = ((existing as any).student_data || {}) as Record<string, unknown>
      studentData.status = 'withdrawn'

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(TABLE_NAME) as any)
        .update({
          student_data: studentData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id.value)

      if (error) {
        return Result.fail(new StudentPersistenceError(`Failed to delete student: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new StudentPersistenceError(
          `Failed to delete student: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async countByStatus(status: StudentStatusType): Promise<number> {
    // We need to filter by student_data->>'status'
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')
      .eq('student_data->>status', status)

    if (error) {
      console.error('countByStatus error:', error)
      return 0
    }

    return count ?? 0
  }

  async getStats(): Promise<StudentStats> {
    // Get total students
    const { count: total } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')

    // Get counts by status
    const statuses: StudentStatusType[] = [
      'pending',
      'profile_incomplete',
      'documents_pending',
      'under_review',
      'verified',
      'enrolled',
      'active',
      'graduated',
      'suspended',
      'withdrawn',
    ]
    const byStatus: Record<string, number> = {}
    for (const status of statuses) {
      byStatus[status] = await this.countByStatus(status)
    }

    // Get counts by academic level (simplified - would need JSONB query)
    const academicLevels: AcademicLevelType[] = [
      'undergraduate',
      'postgraduate',
      'doctoral',
      'certificate',
      'diploma',
    ]
    const byAcademicLevel: Record<string, number> = {}
    for (const level of academicLevels) {
      const { count } = await this.client
        .from(TABLE_NAME)
        .select('*', { count: 'exact', head: true })
        .eq('role', 'student')
        .eq('student_data->>academicLevel', level)

      byAcademicLevel[level] = count ?? 0
    }

    // Get verified count
    const { count: verified } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')
      .eq('student_data->>status', 'verified')

    // Get enrolled count
    const { count: enrolled } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')
      .in('student_data->>status', ['enrolled', 'active'])

    // Get graduated count
    const { count: graduated } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')
      .eq('student_data->>status', 'graduated')

    // Get active this month
    const monthAgo = new Date()
    monthAgo.setMonth(monthAgo.getMonth() - 1)
    const { count: activeThisMonth } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')
      .gte('updated_at', monthAgo.toISOString())

    // Get new this week
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const { count: newThisWeek } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')
      .gte('created_at', weekAgo.toISOString())

    return {
      total: total ?? 0,
      byStatus: byStatus as Record<StudentStatusType, number>,
      byAcademicLevel: byAcademicLevel as Record<AcademicLevelType, number>,
      verified: verified ?? 0,
      enrolled: enrolled ?? 0,
      graduated: graduated ?? 0,
      activeThisMonth: activeThisMonth ?? 0,
      newThisWeek: newThisWeek ?? 0,
    }
  }

  async findPendingVerification(options?: {
    page?: number
    limit?: number
  }): Promise<PaginatedStudents> {
    return this.findMany({
      filters: { status: ['documents_pending', 'under_review'] },
      page: options?.page,
      limit: options?.limit,
    })
  }

  async findBySponsorshipId(sponsorshipId: string): Promise<Result<Student, StudentNotFoundError>> {
    // Query profiles where student_data contains the sponsorshipId
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('role', 'student')
      .contains('student_data', { sponsorshipIds: [sponsorshipId] })
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new StudentNotFoundError(`sponsorship:${sponsorshipId}`))
      }
      this.handleError(error, 'findBySponsorshipId')
    }

    if (!data) {
      return Result.fail(new StudentNotFoundError(`sponsorship:${sponsorshipId}`))
    }

    const student = StudentMapper.toDomain(data as StudentProfileRow)
    if (!student) {
      return Result.fail(new StudentNotFoundError(`sponsorship:${sponsorshipId}`))
    }

    return Result.ok(student)
  }

  async findByEnrollmentId(enrollmentId: string): Promise<Result<Student, StudentNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('role', 'student')
      .eq('student_data->>currentEnrollmentId', enrollmentId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new StudentNotFoundError(`enrollment:${enrollmentId}`))
      }
      this.handleError(error, 'findByEnrollmentId')
    }

    if (!data) {
      return Result.fail(new StudentNotFoundError(`enrollment:${enrollmentId}`))
    }

    const student = StudentMapper.toDomain(data as StudentProfileRow)
    if (!student) {
      return Result.fail(new StudentNotFoundError(`enrollment:${enrollmentId}`))
    }

    return Result.ok(student)
  }

  async findNeedingVerification(options?: {
    step?: 'identity' | 'documents' | 'academic' | 'financial'
    page?: number
    limit?: number
  }): Promise<PaginatedStudents> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('role', 'student')
      .in('student_data->>status', ['documents_pending', 'under_review', 'profile_incomplete'])

    // Filter by specific step if provided
    if (options?.step) {
      const stepField = `student_data->verificationProgress->>${options.step}Verified`
      builder = builder.eq(stepField, 'false')
    }

    builder = builder
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findNeedingVerification error:', error)
      return { students: [], total: 0, page, limit, hasMore: false }
    }

    const students = ((data ?? []) as StudentProfileRow[])
      .map((row) => StudentMapper.toDomain(row))
      .filter((s): s is Student => s !== null)

    const total = count ?? 0

    return {
      students,
      total,
      page,
      limit,
      hasMore: offset + students.length < total,
    }
  }

  async findByExpectedGraduation(year: number): Promise<Student[]> {
    // This would need to look at intakeYear + typical program duration
    // For now, we'll filter by students who might graduate in that year
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('role', 'student')
      .in('student_data->>status', ['enrolled', 'active'])

    if (error) {
      console.error('findByExpectedGraduation error:', error)
      return []
    }

    return ((data ?? []) as StudentProfileRow[])
      .map((row) => StudentMapper.toDomain(row))
      .filter((s): s is Student => {
        if (!s) return false
        // Check if the intake year + typical program duration matches
        const intakeYear = s.intakeYear
        if (!intakeYear) return false
        // Assume 4 years for undergraduate, 2 for postgraduate
        const level = s.academicLevel?.value
        const duration = level === 'postgraduate' || level === 'doctoral' ? 2 : 4
        return intakeYear + duration === year
      })
  }

  // ============ Private Helpers ============

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: StudentFilterOptions): any {
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('student_data->>status', filters.status)
      } else {
        query = query.eq('student_data->>status', filters.status)
      }
    }

    if (filters.academicLevel) {
      if (Array.isArray(filters.academicLevel)) {
        query = query.in('student_data->>academicLevel', filters.academicLevel)
      } else {
        query = query.eq('student_data->>academicLevel', filters.academicLevel)
      }
    }

    if (filters.targetUniversity) {
      query = query.eq('student_data->>targetUniversity', filters.targetUniversity)
    }

    if (filters.intakeYear) {
      query = query.eq('student_data->>intakeYear', filters.intakeYear.toString())
    }

    if (filters.isVerified !== undefined) {
      query = filters.isVerified
        ? query.eq('student_data->>status', 'verified')
        : query.neq('student_data->>status', 'verified')
    }

    if (filters.isEnrolled !== undefined) {
      if (filters.isEnrolled) {
        query = query.in('student_data->>status', ['enrolled', 'active'])
      } else {
        query = query.not('student_data->>status', 'in', '("enrolled","active")')
      }
    }

    if (filters.hasSponsorship !== undefined) {
      if (filters.hasSponsorship) {
        // Has at least one sponsorship
        query = query.neq('student_data->sponsorshipIds', '[]')
      } else {
        query = query.eq('student_data->sponsorshipIds', '[]')
      }
    }

    if (filters.createdAfter) {
      query = query.gte('created_at', filters.createdAfter.toISOString())
    }

    if (filters.createdBefore) {
      query = query.lte('created_at', filters.createdBefore.toISOString())
    }

    if (filters.searchTerm) {
      // Search in target university and program
      query = query.or(
        `student_data->>targetUniversity.ilike.%${filters.searchTerm}%,student_data->>targetProgram.ilike.%${filters.searchTerm}%`
      )
    }

    return query
  }

  private mapSortField(field: 'createdAt' | 'updatedAt' | 'intakeYear' | 'status'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      intakeYear: 'student_data->>intakeYear',
      status: 'student_data->>status',
    }
    return fieldMap[field] || 'created_at'
  }
}
