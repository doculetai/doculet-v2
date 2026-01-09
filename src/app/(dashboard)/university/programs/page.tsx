'use client'

/**
 * University Programs Page
 *
 * Programs management with:
 * - Program list with application requirements
 * - Document type requirements per program
 * - Create/edit programs
 */

import { useState, useMemo, useCallback } from 'react'
import { Button, Badge, Input, Card, Modal, ErrorState } from '@/interface/components/ui'
import { useToast } from '@/interface/components/ui/Toast'
import { ProgramCard } from '@/interface/components/university'
import { usePrograms, useCreateProgram, useUpdateProgram, useDeleteProgram, type ProgramFilters } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

export type ProgramLevel = 'undergraduate' | 'postgraduate' | 'diploma'
export type ProgramMode = 'full_time' | 'part_time' | 'distance'

export interface DocumentRequirement {
  id: string
  type: string
  required: boolean
  description?: string
}

export interface Program {
  id: string
  name: string
  code: string
  faculty: string
  level: ProgramLevel
  mode: ProgramMode
  duration: number // in years
  description: string
  minimumJambScore: number
  documentRequirements: DocumentRequirement[]
  activeApplications: number
  enrolledStudents: number
  isActive: boolean
}

// ============================================================================
// Constants
// ============================================================================

const levelLabels: Record<ProgramLevel, string> = {
  undergraduate: 'Undergraduate',
  postgraduate: 'Postgraduate',
  diploma: 'Diploma',
}

// ============================================================================
// Programs Page Component
// ============================================================================

// Default form state
const defaultFormState = {
  name: '',
  code: '',
  faculty: 'Sciences',
  level: 'undergraduate' as ProgramLevel,
  duration: 4,
  minimumJambScore: 200,
  description: '',
}

export default function ProgramsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState<ProgramLevel | 'all'>('all')
  const [showActiveOnly, setShowActiveOnly] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedProgram, setSelectedProgram] = useState<any>(null)
  const [page, _setPage] = useState(1)
  const limit = 50

  // Form state for create modal
  const [createForm, setCreateForm] = useState(defaultFormState)

  // Form state for edit modal
  const [editForm, setEditForm] = useState(defaultFormState)

  // Toast notifications
  const toast = useToast()

  // Mutations
  const createProgramMutation = useCreateProgram()
  const updateProgramMutation = useUpdateProgram()
  const deleteProgramMutation = useDeleteProgram()

  // Map page level filter to API type filter
  const apiTypeFilter = useMemo((): ProgramFilters['type'] => {
    if (levelFilter === 'all') return undefined
    if (levelFilter === 'undergraduate') return 'undergraduate'
    if (levelFilter === 'postgraduate') return 'masters' // Map postgraduate to masters
    if (levelFilter === 'diploma') return 'diploma'
    return undefined
  }, [levelFilter])

  // Fetch programs from API
  const filters = useMemo((): ProgramFilters => ({
    type: apiTypeFilter,
    isActive: showActiveOnly ? true : undefined,
    search: searchQuery || undefined,
  }), [apiTypeFilter, showActiveOnly, searchQuery])

  const {
    data: programsData,
    isLoading,
    error,
  } = usePrograms(filters, page, limit)

  // Map API programs to page format
  const programs = useMemo(() => {
    if (!programsData?.items) return []
    return programsData.items.map((apiProgram: any) => ({
      id: apiProgram.id,
      name: apiProgram.name,
      code: apiProgram.code,
      faculty: apiProgram.department || 'Unknown',
      level: apiProgram.type === 'undergraduate' ? 'undergraduate' as const
        : apiProgram.type === 'postgraduate' ? 'postgraduate' as const
        : 'diploma' as const,
      mode: 'full_time' as const, // Not in API DTO
      duration: 4, // Not in API DTO
      description: apiProgram.description || '',
      minimumJambScore: 0, // Not in API DTO
      documentRequirements: [], // TODO: Get from program requirements
      activeApplications: 0, // TODO: Get from applications count
      enrolledStudents: 0, // TODO: Get from enrollments count
      isActive: apiProgram.isActive ?? true,
    }))
  }, [programsData])

  // Filter programs (already filtered by API, but keep for consistency)
  const filteredPrograms = programs

  // Handle edit program selection - populate edit form
  const handleSelectProgram = useCallback((program: any) => {
    setEditForm({
      name: program.name,
      code: program.code,
      faculty: program.faculty,
      level: program.level,
      duration: program.duration,
      minimumJambScore: program.minimumJambScore,
      description: program.description,
    })
    setSelectedProgram(program)
  }, [])

  // Handle create program submission
  const handleCreateProgram = async () => {
    if (!createForm.name.trim() || !createForm.code.trim()) {
      toast.error('Validation error', 'Program name and code are required')
      return
    }

    try {
      await createProgramMutation.mutateAsync({
        universityId: '', // Will be set by backend from auth context
        name: createForm.name,
        code: createForm.code,
        type: createForm.level === 'undergraduate' ? 'undergraduate' : createForm.level === 'postgraduate' ? 'masters' : 'diploma',
        department: createForm.faculty,
        description: createForm.description,
        funding: [], // Will be configured separately
        intakes: [], // Will be configured separately
      })

      toast.success('Program created', `${createForm.name} has been created successfully`)
      setIsCreateModalOpen(false)
      setCreateForm(defaultFormState)
    } catch (error) {
      toast.error('Failed to create program', error instanceof Error ? error.message : 'An error occurred')
    }
  }

  // Handle update program submission
  const handleUpdateProgram = async () => {
    if (!selectedProgram || !editForm.name.trim() || !editForm.code.trim()) {
      toast.error('Validation error', 'Program name and code are required')
      return
    }

    try {
      await updateProgramMutation.mutateAsync({
        id: selectedProgram.id,
        data: {
          name: editForm.name,
          code: editForm.code,
          type: editForm.level === 'undergraduate' ? 'undergraduate' : editForm.level === 'postgraduate' ? 'masters' : 'diploma',
          department: editForm.faculty,
          description: editForm.description,
        },
      })

      toast.success('Program updated', `${editForm.name} has been updated successfully`)
      setSelectedProgram(null)
    } catch (error) {
      toast.error('Failed to update program', error instanceof Error ? error.message : 'An error occurred')
    }
  }

  // Handle delete program
  const handleDeleteProgram = async () => {
    if (!selectedProgram) return

    if (!window.confirm(`Are you sure you want to delete "${selectedProgram.name}"? This action cannot be undone.`)) {
      return
    }

    try {
      await deleteProgramMutation.mutateAsync(selectedProgram.id)
      toast.success('Program deleted', `${selectedProgram.name} has been deleted`)
      setSelectedProgram(null)
    } catch (error) {
      toast.error('Failed to delete program', error instanceof Error ? error.message : 'An error occurred')
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-surface-raised rounded w-48 mb-4" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 bg-surface-raised rounded-xl" />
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
          title="Failed to load programs"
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
            <h1 className="text-heading-xl text-fg">Programs</h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage academic programs and document requirements
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="secondary" size="md">
              {programsData?.total ?? filteredPrograms.length} programs
            </Badge>
            <Button variant="primary" size="md" onClick={() => setIsCreateModalOpen(true)}>
              <PlusIcon className="w-4 h-4 mr-2" />
              Add Program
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
                placeholder="Search by program name, code, or faculty..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                startIcon={<SearchIcon className="w-4 h-4" />}
              />
            </div>

            {/* Level Filter */}
            <div className="flex flex-wrap gap-2">
              {(['all', 'undergraduate', 'postgraduate', 'diploma'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setLevelFilter(level)}
                  className={`
                    px-3 py-1.5 rounded-lg text-label-sm font-medium
                    transition-all duration-150
                    ${
                      levelFilter === level
                        ? 'bg-brand text-white'
                        : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover hover:text-fg'
                    }
                  `}
                >
                  {level === 'all' ? 'All Levels' : levelLabels[level]}
                </button>
              ))}
            </div>

            {/* Active Only Toggle */}
            <button
              type="button"
              onClick={() => setShowActiveOnly(!showActiveOnly)}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-lg text-label-sm font-medium
                transition-all duration-150
                ${
                  showActiveOnly
                    ? 'bg-success-bg text-success'
                    : 'bg-surface-tertiary text-fg-muted hover:bg-surface-hover hover:text-fg'
                }
              `}
            >
              <span
                className={`
                  w-4 h-4 rounded border-2 flex items-center justify-center
                  ${showActiveOnly ? 'bg-success border-success' : 'border-border'}
                `}
              >
                {showActiveOnly && <CheckIcon className="w-3 h-3 text-white" />}
              </span>
              Active Only
            </button>
          </div>
        </Card>
      </section>

      {/* Programs Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredPrograms.map((program, index) => (
          <ProgramCard
            key={program.id}
            program={program}
            onEdit={() => handleSelectProgram(program)}
            className="animate-fade-up"
            style={{ animationDelay: `${(index + 2) * 50}ms` }}
          />
        ))}
      </section>

      {/* Empty State */}
      {filteredPrograms.length === 0 && (
        <div className="text-center py-12 animate-fade-up">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-tertiary flex items-center justify-center">
            <ProgramsIcon className="w-8 h-8 text-fg-muted" />
          </div>
          <h3 className="text-heading-md text-fg mb-2">No programs found</h3>
          <p className="text-body-md text-fg-muted mb-4">
            Try adjusting your search or filter criteria
          </p>
          <Button variant="primary" onClick={() => setIsCreateModalOpen(true)}>
            <PlusIcon className="w-4 h-4 mr-2" />
            Add New Program
          </Button>
        </div>
      )}

      {/* Create Program Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false)
          setCreateForm(defaultFormState)
        }}
        title="Add New Program"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Program Name"
              placeholder="e.g., Computer Science"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            />
            <Input
              label="Program Code"
              placeholder="e.g., CSC"
              value={createForm.code}
              onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-label-sm text-fg mb-2">Faculty</label>
              <select
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-light text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                value={createForm.faculty}
                onChange={(e) => setCreateForm({ ...createForm, faculty: e.target.value })}
              >
                <option>Sciences</option>
                <option>Engineering</option>
                <option>Medicine</option>
                <option>Law</option>
                <option>Social Sciences</option>
                <option>Management Sciences</option>
                <option>Arts</option>
              </select>
            </div>
            <div>
              <label className="block text-label-sm text-fg mb-2">Level</label>
              <select
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-light text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                value={createForm.level}
                onChange={(e) => setCreateForm({ ...createForm, level: e.target.value as ProgramLevel })}
              >
                <option value="undergraduate">Undergraduate</option>
                <option value="postgraduate">Postgraduate</option>
                <option value="diploma">Diploma</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Duration (Years)"
              type="number"
              placeholder="4"
              value={String(createForm.duration)}
              onChange={(e) => setCreateForm({ ...createForm, duration: Number(e.target.value) || 4 })}
            />
            <Input
              label="Minimum JAMB Score"
              type="number"
              placeholder="250"
              value={String(createForm.minimumJambScore)}
              onChange={(e) => setCreateForm({ ...createForm, minimumJambScore: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="block text-label-sm text-fg mb-2">Description</label>
            <textarea
              className="w-full px-3 py-2 rounded-lg bg-surface border border-border-light text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              rows={3}
              placeholder="Brief description of the program..."
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            />
          </div>
          <div className="pt-4 border-t border-border-light">
            <h4 className="text-label-md text-fg mb-3">Document Requirements</h4>
            <p className="text-body-sm text-fg-muted mb-4">
              Document requirements can be configured after creating the program.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-border-light mt-4">
          <Button
            variant="secondary"
            onClick={() => {
              setIsCreateModalOpen(false)
              setCreateForm(defaultFormState)
            }}
            disabled={createProgramMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleCreateProgram}
            loading={createProgramMutation.isPending}
            loadingText="Creating..."
          >
            Create Program
          </Button>
        </div>
      </Modal>

      {/* Edit Program Modal */}
      {selectedProgram && (
        <Modal
          isOpen={!!selectedProgram}
          onClose={() => setSelectedProgram(null)}
          title={`Edit: ${selectedProgram.name}`}
          size="lg"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Program Name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
              <Input
                label="Program Code"
                value={editForm.code}
                onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Duration (Years)"
                type="number"
                value={String(editForm.duration)}
                onChange={(e) => setEditForm({ ...editForm, duration: Number(e.target.value) || 4 })}
              />
              <Input
                label="Minimum JAMB Score"
                type="number"
                value={String(editForm.minimumJambScore)}
                onChange={(e) => setEditForm({ ...editForm, minimumJambScore: Number(e.target.value) || 0 })}
              />
            </div>
            <div>
              <label className="block text-label-sm text-fg mb-2">Description</label>
              <textarea
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border-light text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
            <div className="pt-4 border-t border-border-light">
              <h4 className="text-label-md text-fg mb-3">Document Requirements</h4>
              <div className="space-y-2">
                {selectedProgram.documentRequirements.map((req: DocumentRequirement) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between p-3 bg-surface-tertiary rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`
                          w-5 h-5 rounded border-2 flex items-center justify-center
                          ${req.required ? 'bg-brand border-brand' : 'border-border'}
                        `}
                      >
                        {req.required && <CheckIcon className="w-3 h-3 text-white" />}
                      </span>
                      <div>
                        <span className="text-label-sm text-fg">{req.type}</span>
                        {req.description && (
                          <p className="text-body-xs text-fg-muted">{req.description}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant={req.required ? 'primary' : 'secondary'} size="sm">
                      {req.required ? 'Required' : 'Optional'}
                    </Badge>
                  </div>
                ))}
              </div>
              <Button variant="secondary" size="sm" className="mt-3">
                <PlusIcon className="w-4 h-4 mr-1" />
                Add Requirement
              </Button>
            </div>
          </div>
          <div className="flex justify-between gap-3 pt-4 border-t border-border-light mt-4">
            <Button
              variant="secondary"
              onClick={handleDeleteProgram}
              disabled={updateProgramMutation.isPending || deleteProgramMutation.isPending}
              loading={deleteProgramMutation.isPending}
            >
              <TrashIcon className="w-4 h-4 mr-1" />
              Delete Program
            </Button>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setSelectedProgram(null)}
                disabled={updateProgramMutation.isPending || deleteProgramMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleUpdateProgram}
                loading={updateProgramMutation.isPending}
                loadingText="Saving..."
                disabled={deleteProgramMutation.isPending}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </Modal>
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

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function ProgramsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  )
}
