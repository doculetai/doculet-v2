'use client'

/**
 * Admin Institutions Management Page
 *
 * University/institution management for platform administrators:
 * - List of registered universities with filtering
 * - Institution details: name, country, verification count, status, joined date
 * - Approve/suspend universities
 * - View university activity
 * - Add new institution manually
 */

import { useState, useMemo } from 'react'
import {
  Button,
  Badge,
  Input,
  DataTable,
  Modal,
  ModalFooter,
  type ColumnDef,
  type RowAction,
} from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useInstitutions,
  useCreateInstitution,
  useUpdateInstitutionStatus,
  type Institution,
  type InstitutionStatus,
  type InstitutionType,
  type InstitutionFilters,
} from '@/lib/react-query/hooks'

// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<InstitutionStatus, { label: string; variant: Intent }> = {
  pending: { label: 'Pending', variant: 'warning' },
  active: { label: 'Active', variant: 'success' },
  suspended: { label: 'Suspended', variant: 'danger' },
  rejected: { label: 'Rejected', variant: 'secondary' },
}

const typeConfig: Record<InstitutionType, { label: string; variant: Intent }> = {
  university: { label: 'University', variant: 'primary' },
  college: { label: 'College', variant: 'info' },
  polytechnic: { label: 'Polytechnic', variant: 'brand' },
  other: { label: 'Other', variant: 'secondary' },
}

const countryOptions = [
  { value: '', label: 'All Countries' },
  { value: 'Nigeria', label: 'Nigeria' },
  { value: 'Ghana', label: 'Ghana' },
  { value: 'Kenya', label: 'Kenya' },
  { value: 'South Africa', label: 'South Africa' },
]

// ============================================================================
// Institutions Page
// ============================================================================

export default function AdminInstitutionsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<InstitutionStatus | 'all'>('all')
  const [typeFilter, setTypeFilter] = useState<InstitutionType | 'all'>('all')
  const [countryFilter, setCountryFilter] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showActivityModal, setShowActivityModal] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [selectedInstitution, setSelectedInstitution] = useState<Institution | null>(null)
  const [statusAction, setStatusAction] = useState<'approve' | 'suspend' | 'reject'>('approve')
  const [statusReason, setStatusReason] = useState('')

  // Build filters
  const filters: InstitutionFilters = useMemo(
    () => ({
      search: searchQuery || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      type: typeFilter !== 'all' ? typeFilter : undefined,
      country: countryFilter || undefined,
    }),
    [searchQuery, statusFilter, typeFilter, countryFilter]
  )

  // Fetch institutions
  const { data, isLoading, error, refetch } = useInstitutions(filters)
  const createInstitution = useCreateInstitution()
  const updateStatus = useUpdateInstitutionStatus()

  const institutions = useMemo(() => data?.items ?? [], [data?.items])

  // Stats
  const stats: StatItem[] = useMemo(() => {
    const allInstitutions = data?.items ?? []
    const activeCount = allInstitutions.filter((i) => i.status === 'active').length
    const pendingCount = allInstitutions.filter((i) => i.status === 'pending').length
    const totalVerifications = allInstitutions.reduce((sum, i) => sum + i.verificationCount, 0)

    return [
      {
        label: 'Total Institutions',
        value: allInstitutions.length,
        icon: <BuildingIcon className="w-5 h-5" />,
      },
      {
        label: 'Active',
        value: activeCount,
        icon: <CheckIcon className="w-5 h-5" />,
        change: { value: 12, type: 'increase', period: 'this month' },
      },
      {
        label: 'Pending Approval',
        value: pendingCount,
        icon: <ClockIcon className="w-5 h-5" />,
      },
      {
        label: 'Total Verifications',
        value: formatNumber(totalVerifications),
        icon: <VerificationIcon className="w-5 h-5" />,
        change: { value: 8, type: 'increase', period: 'this month' },
      },
    ]
  }, [data?.items])

  // Table columns
  const columns: ColumnDef<Institution>[] = [
    {
      id: 'name',
      header: 'Institution',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
            {row.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.logoUrl} alt={row.name} className="w-8 h-8 rounded object-cover" />
            ) : (
              <span className="text-label-sm text-brand font-semibold">
                {row.shortName?.slice(0, 2) ?? row.name.slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <p className="text-label-sm text-fg font-medium">{row.name}</p>
            {row.shortName && <p className="text-body-xs text-fg-muted">{row.shortName}</p>}
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'type',
      header: 'Type',
      cell: ({ row }) => (
        <Badge variant={typeConfig[row.type].variant} size="sm">
          {typeConfig[row.type].label}
        </Badge>
      ),
      sortable: true,
    },
    {
      id: 'country',
      header: 'Location',
      cell: ({ row }) => (
        <div className="text-body-sm">
          <p className="text-fg">{row.country}</p>
          {row.city && <p className="text-body-xs text-fg-muted">{row.city}, {row.state}</p>}
        </div>
      ),
      sortable: true,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={statusConfig[row.status].variant} size="sm" dot>
          {statusConfig[row.status].label}
        </Badge>
      ),
      sortable: true,
    },
    {
      id: 'stats',
      header: 'Activity',
      cell: ({ row }) => (
        <div className="text-body-sm">
          <p className="text-fg tabular-nums">
            {formatNumber(row.verificationCount)} verifications
          </p>
          <p className="text-body-xs text-fg-muted tabular-nums">
            {formatNumber(row.studentCount)} students
          </p>
        </div>
      ),
    },
    {
      id: 'joinedAt',
      header: 'Joined',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">{formatDate(new Date(row.joinedAt))}</span>
      ),
      sortable: true,
    },
  ]

  // Row actions
  const rowActions: RowAction<Institution>[] = [
    {
      id: 'view-activity',
      label: 'View Activity',
      onClick: (institution) => {
        setSelectedInstitution(institution)
        setShowActivityModal(true)
      },
    },
    {
      id: 'approve',
      label: 'Approve',
      onClick: (institution) => {
        setSelectedInstitution(institution)
        setStatusAction('approve')
        setStatusReason('')
        setShowStatusModal(true)
      },
      hidden: (institution) => institution.status === 'active',
    },
    {
      id: 'suspend',
      label: 'Suspend',
      onClick: (institution) => {
        setSelectedInstitution(institution)
        setStatusAction('suspend')
        setStatusReason('')
        setShowStatusModal(true)
      },
      hidden: (institution) => institution.status === 'suspended' || institution.status === 'pending',
      variant: 'danger',
    },
    {
      id: 'reject',
      label: 'Reject',
      onClick: (institution) => {
        setSelectedInstitution(institution)
        setStatusAction('reject')
        setStatusReason('')
        setShowStatusModal(true)
      },
      hidden: (institution) => institution.status !== 'pending',
      variant: 'danger',
    },
  ]

  // Handle status update
  const handleStatusUpdate = async () => {
    if (!selectedInstitution) return

    const statusMap: Record<typeof statusAction, InstitutionStatus> = {
      approve: 'active',
      suspend: 'suspended',
      reject: 'rejected',
    }

    try {
      await updateStatus.mutateAsync({
        institutionId: selectedInstitution.id,
        status: statusMap[statusAction],
        reason: statusReason || undefined,
      })
      setShowStatusModal(false)
      setSelectedInstitution(null)
    } catch (err) {
      console.error('Failed to update status:', err)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <BuildingIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load institutions</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {error instanceof Error ? error.message : 'An unexpected error occurred'}
        </p>
        <Button variant="secondary" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Institution <span className="text-brand">Management</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage universities and educational institutions on the platform
            </p>
          </div>

          <Button variant="primary" size="lg" onClick={() => setShowCreateModal(true)}>
            <PlusIcon className="w-4 h-4 mr-2" />
            Add Institution
          </Button>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={stats} columns={4} />
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <Input
              placeholder="Search by name, email, or abbreviation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as InstitutionStatus | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as InstitutionType | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Types</option>
              <option value="university">University</option>
              <option value="polytechnic">Polytechnic</option>
              <option value="college">College</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Country Filter */}
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Country:</span>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              {countryOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filters summary */}
        {(statusFilter !== 'all' || typeFilter !== 'all' || countryFilter || searchQuery) && (
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className="text-body-sm text-fg-muted">Filters:</span>
            {searchQuery && (
              <Badge variant="secondary" size="sm">
                Search: {searchQuery}
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            {statusFilter !== 'all' && (
              <Badge variant={statusConfig[statusFilter].variant} size="sm">
                {statusConfig[statusFilter].label}
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            {typeFilter !== 'all' && (
              <Badge variant={typeConfig[typeFilter].variant} size="sm">
                {typeConfig[typeFilter].label}
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            {countryFilter && (
              <Badge variant="info" size="sm">
                {countryFilter}
                <button
                  type="button"
                  onClick={() => setCountryFilter('')}
                  className="ml-1 hover:text-error"
                >
                  x
                </button>
              </Badge>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setStatusFilter('all')
                setTypeFilter('all')
                setCountryFilter('')
              }}
              className="text-label-sm text-brand hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </section>

      {/* Institutions Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <DataTable
          data={institutions}
          columns={columns}
          getRowId={(row) => row.id}
          rowActions={rowActions}
          selectable
          hoverable
          emptyMessage="No institutions found matching your criteria"
          emptyIcon={<BuildingIcon className="w-12 h-12" />}
        />

        {/* Results count */}
        <div className="mt-4 text-body-sm text-fg-muted">
          Showing {institutions.length} of {data?.total ?? 0} institutions
        </div>
      </section>

      {/* Create Institution Modal */}
      <CreateInstitutionModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={async (formData) => {
          await createInstitution.mutateAsync(formData)
          setShowCreateModal(false)
        }}
        isLoading={createInstitution.isPending}
      />

      {/* Activity Modal */}
      <Modal
        open={showActivityModal}
        onClose={() => {
          setShowActivityModal(false)
          setSelectedInstitution(null)
        }}
        title={`Activity - ${selectedInstitution?.name ?? ''}`}
        size="lg"
      >
        {selectedInstitution && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-surface-cream rounded-lg p-4">
                <p className="text-label-sm text-fg-muted">Total Verifications</p>
                <p className="text-display-sm text-fg font-semibold">
                  {formatNumber(selectedInstitution.verificationCount)}
                </p>
              </div>
              <div className="bg-surface-cream rounded-lg p-4">
                <p className="text-label-sm text-fg-muted">Total Students</p>
                <p className="text-display-sm text-fg font-semibold">
                  {formatNumber(selectedInstitution.studentCount)}
                </p>
              </div>
              <div className="bg-surface-cream rounded-lg p-4">
                <p className="text-label-sm text-fg-muted">Documents Processed</p>
                <p className="text-display-sm text-fg font-semibold">
                  {formatNumber(selectedInstitution.documentCount)}
                </p>
              </div>
              <div className="bg-surface-cream rounded-lg p-4">
                <p className="text-label-sm text-fg-muted">Last Active</p>
                <p className="text-body-md text-fg">
                  {selectedInstitution.lastActiveAt
                    ? formatRelativeTime(new Date(selectedInstitution.lastActiveAt))
                    : 'Never'}
                </p>
              </div>
            </div>

            <div className="border-t border-border-light pt-4">
              <h4 className="text-label-md text-fg mb-3">Institution Details</h4>
              <div className="space-y-2 text-body-sm">
                <p>
                  <span className="text-fg-muted">Email:</span>{' '}
                  <span className="text-fg">{selectedInstitution.email}</span>
                </p>
                {selectedInstitution.phone && (
                  <p>
                    <span className="text-fg-muted">Phone:</span>{' '}
                    <span className="text-fg">{selectedInstitution.phone}</span>
                  </p>
                )}
                {selectedInstitution.website && (
                  <p>
                    <span className="text-fg-muted">Website:</span>{' '}
                    <a
                      href={selectedInstitution.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand hover:underline"
                    >
                      {selectedInstitution.website}
                    </a>
                  </p>
                )}
                <p>
                  <span className="text-fg-muted">Joined:</span>{' '}
                  <span className="text-fg">{formatDate(new Date(selectedInstitution.joinedAt))}</span>
                </p>
                {selectedInstitution.verifiedAt && (
                  <p>
                    <span className="text-fg-muted">Verified:</span>{' '}
                    <span className="text-fg">{formatDate(new Date(selectedInstitution.verifiedAt))}</span>
                  </p>
                )}
                {selectedInstitution.suspensionReason && (
                  <p>
                    <span className="text-fg-muted">Suspension Reason:</span>{' '}
                    <span className="text-error">{selectedInstitution.suspensionReason}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setShowActivityModal(false)
              setSelectedInstitution(null)
            }}
          >
            Close
          </Button>
        </ModalFooter>
      </Modal>

      {/* Status Update Modal */}
      <Modal
        open={showStatusModal}
        onClose={() => {
          setShowStatusModal(false)
          setSelectedInstitution(null)
        }}
        title={`${statusAction === 'approve' ? 'Approve' : statusAction === 'suspend' ? 'Suspend' : 'Reject'} Institution`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-body-md text-fg">
            Are you sure you want to {statusAction}{' '}
            <span className="font-semibold">{selectedInstitution?.name}</span>?
          </p>

          {(statusAction === 'suspend' || statusAction === 'reject') && (
            <div>
              <label className="block text-label-sm text-fg mb-1.5">
                Reason {statusAction === 'suspend' && '(optional)'}
              </label>
              <textarea
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder={`Enter reason for ${statusAction}...`}
                className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
                rows={3}
              />
            </div>
          )}
        </div>
        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setShowStatusModal(false)
              setSelectedInstitution(null)
            }}
          >
            Cancel
          </Button>
          <Button
            variant={statusAction === 'approve' ? 'success' : 'danger'}
            onClick={handleStatusUpdate}
            loading={updateStatus.isPending}
          >
            {statusAction === 'approve' ? 'Approve' : statusAction === 'suspend' ? 'Suspend' : 'Reject'}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Create Institution Modal
// ============================================================================

interface CreateInstitutionModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: {
    name: string
    shortName?: string
    type: InstitutionType
    country: string
    state?: string
    city?: string
    email: string
    phone?: string
    website?: string
  }) => Promise<void>
  isLoading: boolean
}

function CreateInstitutionModal({ isOpen, onClose, onSubmit, isLoading }: CreateInstitutionModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    shortName: '',
    type: 'university' as InstitutionType,
    country: 'Nigeria',
    state: '',
    city: '',
    email: '',
    phone: '',
    website: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSubmit({
      ...formData,
      shortName: formData.shortName || undefined,
      state: formData.state || undefined,
      city: formData.city || undefined,
      phone: formData.phone || undefined,
      website: formData.website || undefined,
    })
    setFormData({
      name: '',
      shortName: '',
      type: 'university',
      country: 'Nigeria',
      state: '',
      city: '',
      email: '',
      phone: '',
      website: '',
    })
  }

  return (
    <Modal open={isOpen} onClose={onClose} title="Add New Institution" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Institution Name"
            placeholder="e.g., University of Lagos"
            value={formData.name}
            onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
            required
          />
          <Input
            label="Short Name / Abbreviation"
            placeholder="e.g., UNILAG"
            value={formData.shortName}
            onChange={(e) => setFormData((f) => ({ ...f, shortName: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-label-sm font-medium text-fg mb-1.5">Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData((f) => ({ ...f, type: e.target.value as InstitutionType }))}
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="university">University</option>
              <option value="polytechnic">Polytechnic</option>
              <option value="college">College</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-label-sm font-medium text-fg mb-1.5">Country</label>
            <select
              value={formData.country}
              onChange={(e) => setFormData((f) => ({ ...f, country: e.target.value }))}
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="Nigeria">Nigeria</option>
              <option value="Ghana">Ghana</option>
              <option value="Kenya">Kenya</option>
              <option value="South Africa">South Africa</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="State / Province"
            placeholder="e.g., Lagos"
            value={formData.state}
            onChange={(e) => setFormData((f) => ({ ...f, state: e.target.value }))}
          />
          <Input
            label="City"
            placeholder="e.g., Lagos"
            value={formData.city}
            onChange={(e) => setFormData((f) => ({ ...f, city: e.target.value }))}
          />
        </div>

        <Input
          label="Email"
          type="email"
          placeholder="registrar@university.edu.ng"
          value={formData.email}
          onChange={(e) => setFormData((f) => ({ ...f, email: e.target.value }))}
          required
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Phone"
            placeholder="+234 xxx xxx xxxx"
            value={formData.phone}
            onChange={(e) => setFormData((f) => ({ ...f, phone: e.target.value }))}
          />
          <Input
            label="Website"
            placeholder="https://university.edu.ng"
            value={formData.website}
            onChange={(e) => setFormData((f) => ({ ...f, website: e.target.value }))}
          />
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={isLoading}>
            Add Institution
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-NG').format(num)
}

// ============================================================================
// Icons
// ============================================================================

function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function VerificationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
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

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}
