'use client'

/**
 * University Students Page
 *
 * Enrolled students management with:
 * - Student list with verified documents
 * - Search and filter
 * - View student documents
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Badge, Input, Card, ErrorState } from '@/interface/components/ui'
import { useEnrollments, type EnrollmentFilters } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type StudentStatus = 'active' | 'graduated' | 'suspended' | 'deferred'

interface StudentDocument {
  id: string
  type: string
  name: string
  verifiedAt: Date
}

type Student = {
  id: string
  name: string
  email: string
  matricNumber: string
  program: string
  faculty: string
  level: number
  status: StudentStatus
  enrolledAt: Date
  documents: StudentDocument[]
  cgpa?: number
}

// ============================================================================
// Constants
// ============================================================================

const statusFilters: { value: StudentStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All Students' },
  { value: 'active', label: 'Active' },
  { value: 'graduated', label: 'Graduated' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'deferred', label: 'Deferred' },
]

const facultyFilters = [
  'All Faculties',
  'Sciences',
  'Engineering',
  'Medicine',
  'Law',
  'Social Sciences',
  'Management Sciences',
  'Arts',
]

// ============================================================================
// Helper Functions
// ============================================================================

function getStatusBadge(status: StudentStatus) {
  const config = {
    active: { variant: 'success' as const, label: 'Active' },
    graduated: { variant: 'info' as const, label: 'Graduated' },
    suspended: { variant: 'danger' as const, label: 'Suspended' },
    deferred: { variant: 'warning' as const, label: 'Deferred' },
  }
  return config[status]
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

// ============================================================================
// Students Page Component
// ============================================================================

export default function StudentsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StudentStatus | 'all'>('all')
  const [facultyFilter, setFacultyFilter] = useState('All Faculties')
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null)
  const [page, _setPage] = useState(1)
  const limit = 50

  // Map page status filter to API status
  const apiStatusFilter = useMemo((): EnrollmentFilters['status'] => {
    if (statusFilter === 'all') return undefined
    if (statusFilter === 'active') return 'active'
    if (statusFilter === 'graduated') return 'completed'
    if (statusFilter === 'suspended') return 'suspended'
    if (statusFilter === 'deferred') return 'deferred'
    return undefined
  }, [statusFilter])

  // Fetch enrollments (students) from API
  const filters = useMemo((): EnrollmentFilters => ({
    status: apiStatusFilter,
    isActive: statusFilter === 'active' ? true : undefined,
  }), [apiStatusFilter, statusFilter])

  const {
    data: enrollmentsData,
    isLoading,
    error,
  } = useEnrollments(filters, page, limit)

  // Map API enrollments to page format
  const students: Student[] = useMemo(() => {
    if (!enrollmentsData?.items) return []
    return enrollmentsData.items.map((enrollment: any): Student => ({
      id: enrollment.id,
      name: enrollment.student?.name || 'Unknown Student',
      email: enrollment.student?.email || '',
      matricNumber: enrollment.student?.matricNumber || '',
      program: enrollment.programName || 'Unknown Program',
      faculty: enrollment.program?.department || 'Unknown',
      level: 0, // Not in enrollment DTO
      status: enrollment.status === 'active' ? 'active'
        : enrollment.status === 'completed' ? 'graduated'
        : enrollment.status === 'cancelled' ? 'suspended'
        : enrollment.status === 'deferred' ? 'deferred'
        : 'active',
      enrolledAt: new Date(enrollment.createdAt),
      documents: [], // TODO: Fetch documents separately
      cgpa: undefined, // Not in enrollment DTO
    }))
  }, [enrollmentsData])

  // Filter students by search query and faculty
  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesSearch =
        searchQuery === '' ||
        student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.matricNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.program.toLowerCase().includes(searchQuery.toLowerCase()) ||
        student.email.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesFaculty =
        facultyFilter === 'All Faculties' || student.faculty === facultyFilter
      return matchesSearch && matchesFaculty
    })
  }, [students, searchQuery, facultyFilter])

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-surface-raised rounded w-48 mb-4" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-surface-raised rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-12 text-center">
        <ErrorState
          title="Failed to load students"
          message={error instanceof Error ? error.message : 'An error occurred'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">Enrolled Students</h1>
            <p className="text-body-md text-fg-muted mt-1">
              View and manage enrolled students and their verified documents
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" size="md">
              {enrollmentsData?.total ?? filteredStudents.length} students
            </Badge>
            <Button variant="secondary" size="sm">
              <ExportIcon className="w-4 h-4 mr-2" />
              Export List
            </Button>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <Card padding="md">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <Input
                placeholder="Search by name, matric number, program, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                startIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Faculty Filter */}
            <select
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
              className="
                px-3 py-2 rounded-lg
                bg-surface border border-border-light
                text-body-sm text-fg
                focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                transition-colors
              "
            >
              {facultyFilters.map((faculty) => (
                <option key={faculty} value={faculty}>
                  {faculty}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  className={`
                    px-3 py-1.5 rounded-lg text-label-sm font-medium
                    transition-all duration-150
                    ${
                      statusFilter === filter.value
                        ? 'bg-brand text-white'
                        : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }
                  `}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </section>

      {/* Students Table */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
          {/* Table Header */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-4 px-6 py-4 bg-surface-tertiary border-b border-border-light">
            <div className="col-span-3 text-label-xs text-fg-muted uppercase tracking-wider">
              Student
            </div>
            <div className="col-span-2 text-label-xs text-fg-muted uppercase tracking-wider">
              Matric No.
            </div>
            <div className="col-span-2 text-label-xs text-fg-muted uppercase tracking-wider">
              Program
            </div>
            <div className="col-span-1 text-label-xs text-fg-muted uppercase tracking-wider">
              Level
            </div>
            <div className="col-span-1 text-label-xs text-fg-muted uppercase tracking-wider">
              CGPA
            </div>
            <div className="col-span-1 text-label-xs text-fg-muted uppercase tracking-wider">
              Status
            </div>
            <div className="col-span-2 text-label-xs text-fg-muted uppercase tracking-wider text-right">
              Actions
            </div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-border-light">
            {filteredStudents.map((student, index) => {
              const statusConfig = getStatusBadge(student.status)
              const isExpanded = expandedStudent === student.id

              return (
                <div
                  key={student.id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${(index + 3) * 30}ms` }}
                >
                  {/* Main Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 px-6 py-4 hover:bg-surface-hover transition-colors">
                    {/* Student Info */}
                    <div className="col-span-3 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center text-brand text-label-sm font-medium flex-shrink-0">
                        {student.name
                          .split(' ')
                          .map((n: string) => n[0])
                          .join('')}
                      </div>
                      <div className="min-w-0">
                        <p className="text-label-sm text-fg font-medium truncate">
                          {student.name}
                        </p>
                        <p className="text-body-xs text-fg-muted truncate">{student.email}</p>
                      </div>
                    </div>

                    {/* Matric Number */}
                    <div className="col-span-2 flex items-center">
                      <span className="text-body-sm text-fg font-mono">
                        {student.matricNumber}
                      </span>
                    </div>

                    {/* Program */}
                    <div className="col-span-2 flex items-center">
                      <div className="min-w-0">
                        <p className="text-body-sm text-fg truncate">{student.program}</p>
                        <p className="text-body-xs text-fg-muted">{student.faculty}</p>
                      </div>
                    </div>

                    {/* Level */}
                    <div className="col-span-1 flex items-center">
                      <span className="text-body-sm text-fg">{student.level}L</span>
                    </div>

                    {/* CGPA */}
                    <div className="col-span-1 flex items-center">
                      <span
                        className={`
                        text-body-sm font-medium
                        ${
                          student.cgpa && student.cgpa >= 4.5
                            ? 'text-success'
                            : student.cgpa && student.cgpa >= 3.5
                            ? 'text-brand'
                            : student.cgpa && student.cgpa >= 2.5
                            ? 'text-fg'
                            : 'text-warning'
                        }
                      `}
                      >
                        {student.cgpa?.toFixed(2) || '-'}
                      </span>
                    </div>

                    {/* Status */}
                    <div className="col-span-1 flex items-center">
                      <Badge variant={statusConfig.variant} size="sm">
                        {statusConfig.label}
                      </Badge>
                    </div>

                    {/* Actions */}
                    <div className="col-span-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStudent(isExpanded ? null : student.id)
                        }
                        className="p-2 rounded-lg text-fg-muted hover:bg-surface-tertiary hover:text-fg transition-colors"
                        title="View documents"
                      >
                        <DocumentIcon className="w-4 h-4" />
                      </button>
                      <Link
                        href={`/university/students/${student.id}`}
                        className="p-2 rounded-lg text-fg-muted hover:bg-surface-tertiary hover:text-fg transition-colors"
                        title="View profile"
                      >
                        <ViewIcon className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>

                  {/* Expanded Documents Section */}
                  {isExpanded && (
                    <div className="px-6 py-4 bg-surface-tertiary border-t border-border-light animate-fade-up">
                      <h4 className="text-label-sm text-fg mb-3">
                        Verified Documents ({student.documents.length})
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {student.documents.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-border-light"
                          >
                            <div className="w-8 h-8 rounded-lg bg-success-bg flex items-center justify-center">
                              <VerifiedIcon className="w-4 h-4 text-success" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-label-xs text-fg truncate">{doc.type}</p>
                              <p className="text-body-xs text-fg-muted">
                                {formatDate(doc.verifiedAt)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Empty State */}
      {filteredStudents.length === 0 && (
        <div className="text-center py-12 animate-fade-up">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
            <StudentsIcon className="w-8 h-8 text-fg-muted" />
          </div>
          <h3 className="text-heading-md text-fg mb-2">No students found</h3>
          <p className="text-body-md text-fg-muted">
            Try adjusting your search or filter criteria
          </p>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function ExportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function ViewIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function VerifiedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  )
}

function StudentsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}
