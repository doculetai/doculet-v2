'use client'

/**
 * Admin Fraud Detection Queue Page
 *
 * Fraud detection dashboard with:
 * - List of flagged verifications/documents with risk scores
 * - Signal details: type, score, timestamp
 * - Review actions: approve, reject, escalate
 * - Filter by risk level (low, medium, high, critical)
 * - Batch actions for processing multiple items
 */

import { useState, useMemo, useCallback } from 'react'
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
  useAdminFraudQueue,
  useReviewFraudItem,
  useBatchReviewFraud,
  type AdminFraudFilters,
  type FraudQueueItem,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
type SignalType = 'velocity' | 'network' | 'document' | 'behavioral'
type FraudStatus = 'pending' | 'approved' | 'rejected' | 'escalated'

interface FraudSignal {
  id: string
  type: SignalType
  score: number
  description: string
  timestamp: Date
}

interface FlaggedItem {
  id: string
  type: 'verification' | 'document'
  userId: string
  userName: string
  userEmail: string
  riskLevel: RiskLevel
  riskScore: number
  signals: FraudSignal[]
  status: FraudStatus
  documentType?: string
  flaggedAt: Date
  reviewedAt?: Date
  reviewedBy?: string
  notes?: string
}

interface FraudFilters {
  riskLevel: RiskLevel | 'all'
  status: FraudStatus | 'all'
  signalType: SignalType | 'all'
  search: string
}

// ============================================================================
// Helper Functions
// ============================================================================

// Map API FraudQueueItem to page FlaggedItem format
function mapFraudItemToFlaggedItem(item: FraudQueueItem): FlaggedItem {
  // Extract signals from fraudFlags if available
  const signals: FraudSignal[] = []
  if (item.fraudFlags) {
    // Parse fraud flags into signals (this is a simplified mapping)
    Object.entries(item.fraudFlags).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null && 'score' in value) {
        const signalValue = value as { score: unknown; description?: unknown }
        signals.push({
          id: key,
          type: key as SignalType,
          score: typeof signalValue.score === 'number' ? signalValue.score : 0,
          description: typeof signalValue.description === 'string' ? signalValue.description : key,
          timestamp: new Date(item.createdAt),
        })
      }
    })
  }

  // Map status from API to page format
  let status: FraudStatus = 'pending'
  if (item.status === 'approved') status = 'approved'
  else if (item.status === 'rejected') status = 'rejected'
  else if (item.status === 'escalated') status = 'escalated'

  return {
    id: item.id,
    type: item.type,
    userId: item.userId,
    userName: item.userName || 'Unknown User',
    userEmail: item.userEmail || '',
    riskLevel: item.riskLevel,
    riskScore: item.riskLevel === 'critical' ? 90 : item.riskLevel === 'high' ? 75 : item.riskLevel === 'medium' ? 50 : 25,
    signals,
    status,
    documentType: item.documentType || undefined,
    flaggedAt: new Date(item.createdAt),
    reviewedAt: item.status !== 'pending' ? new Date(item.updatedAt) : undefined,
    reviewedBy: item.status !== 'pending' ? 'Admin' : undefined,
  }
}

// ============================================================================
// Mock Data (removed - using API now)
// ============================================================================

// ============================================================================
// Configuration
// ============================================================================

const riskLevelConfig: Record<RiskLevel, { label: string; variant: Intent }> = {
  low: { label: 'Low', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  high: { label: 'High', variant: 'danger' },
  critical: { label: 'Critical', variant: 'danger' },
}

const statusConfig: Record<FraudStatus, { label: string; variant: Intent }> = {
  pending: { label: 'Pending Review', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  escalated: { label: 'Escalated', variant: 'info' },
}

const signalTypeConfig: Record<SignalType, { label: string; icon: React.ReactNode }> = {
  velocity: { label: 'Velocity', icon: <SpeedIcon className="w-4 h-4" /> },
  network: { label: 'Network', icon: <NetworkIcon className="w-4 h-4" /> },
  document: { label: 'Document', icon: <DocumentIcon className="w-4 h-4" /> },
  behavioral: { label: 'Behavioral', icon: <BehaviorIcon className="w-4 h-4" /> },
}

// ============================================================================
// Fraud Detection Page
// ============================================================================

export default function AdminFraudPage() {
  const [filters, setFilters] = useState<FraudFilters>({
    riskLevel: 'all',
    status: 'all',
    signalType: 'all',
    search: '',
  })
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [reviewModal, setReviewModal] = useState<{
    open: boolean
    item?: FlaggedItem
    action?: 'approve' | 'reject' | 'escalate'
  }>({ open: false })
  const [batchModal, setBatchModal] = useState<{
    open: boolean
    action?: 'approve' | 'reject' | 'escalate'
  }>({ open: false })
  const [reviewNotes, setReviewNotes] = useState('')

  const [page] = useState(1)
  const limit = 50

  // Build API filters
  const apiFilters: AdminFraudFilters = useMemo(() => ({
    type: 'all',
    riskLevel: filters.riskLevel !== 'all' ? filters.riskLevel : undefined,
    page,
    limit,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  }), [filters.riskLevel, page])

  // Fetch fraud queue from API
  const { data: fraudData, isLoading, error, refetch } = useAdminFraudQueue(apiFilters)
  const reviewMutation = useReviewFraudItem()
  const batchMutation = useBatchReviewFraud()

  // Map API data to page format
  const fraudItems = useMemo(() => {
    if (!fraudData?.items) return []
    return fraudData.items.map(mapFraudItemToFlaggedItem)
  }, [fraudData])

  // Filter items locally (for status, signal type, and search - risk level is filtered by API)
  const filteredItems = useMemo(() => {
    return fraudItems.filter((item) => {
      const matchesStatus = filters.status === 'all' || item.status === filters.status
      const matchesSignal =
        filters.signalType === 'all' ||
        item.signals.some((s) => s.type === filters.signalType)
      const matchesSearch =
        filters.search === '' ||
        item.userName.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.userEmail.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.id.toLowerCase().includes(filters.search.toLowerCase())

      return matchesStatus && matchesSignal && matchesSearch
    })
  }, [fraudItems, filters])

  // Stats
  const stats: StatItem[] = useMemo(() => {
    const allItems = fraudItems
    const pending = allItems.filter((i) => i.status === 'pending').length
    const critical = allItems.filter((i) => i.riskLevel === 'critical' && i.status === 'pending').length
    const reviewedToday = allItems.filter(
      (i) => i.reviewedAt && isToday(i.reviewedAt)
    ).length

    return [
      {
        label: 'Pending Review',
        value: pending,
        icon: <AlertIcon className="w-5 h-5" />,
        change: pending > 10 ? { value: pending - 10, type: 'increase' as const } : undefined,
      },
      {
        label: 'Critical Items',
        value: critical,
        icon: <CriticalIcon className="w-5 h-5" />,
      },
      {
        label: 'Reviewed Today',
        value: reviewedToday,
        icon: <CheckIcon className="w-5 h-5" />,
      },
      {
        label: 'Total Flagged',
        value: allItems.length,
        icon: <FlagIcon className="w-5 h-5" />,
      },
    ]
  }, [fraudItems])

  // Handle review action
  const handleReview = useCallback(
    async (action: 'approve' | 'reject' | 'escalate') => {
      if (!reviewModal.item) return

      try {
        await reviewMutation.mutateAsync({
          id: reviewModal.item.id,
          action,
          notes: reviewNotes,
        })
        setReviewModal({ open: false })
        setReviewNotes('')
      } catch (err) {
        console.error('Failed to review fraud item:', err)
      }
    },
    [reviewModal.item, reviewNotes, reviewMutation]
  )

  // Note: handleReviewItem removed - using handleReview with modal instead

  // Handle batch action
  const handleBatchAction = useCallback(
    async (action: 'approve' | 'reject' | 'escalate') => {
      if (selectedIds.length === 0) return
      try {
        await batchMutation.mutateAsync({ ids: selectedIds, action })
        setBatchModal({ open: false })
        setSelectedIds([])
      } catch (err) {
        console.error('Failed to batch review items:', err)
      }
    },
    [selectedIds, batchMutation]
  )

  // Error state
  if (error && !isLoading) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load fraud queue</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {(() => {
            if (!error) return 'An error occurred'
            if (typeof error === 'object' && error !== null && 'message' in error) {
              return String((error as { message: unknown }).message)
            }
            return 'An error occurred'
          })()}
        </p>
        <Button variant="secondary" onClick={() => {
          // refetch is a function from useQuery that returns a Promise
          const doRefetch = refetch as (() => Promise<unknown>) | undefined
          if (doRefetch) {
            void doRefetch()
          }
        }}>
          Try again
        </Button>
      </div>
    )
  }

  // Table columns
  const columns: ColumnDef<FlaggedItem>[] = [
    {
      id: 'item',
      header: 'Flagged Item',
      cell: ({ row }) => (
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-surface-tertiary">
            {row.type === 'verification' ? (
              <VerifyIcon className="w-5 h-5 text-fg-muted" />
            ) : (
              <DocumentIcon className="w-5 h-5 text-fg-muted" />
            )}
          </div>
          <div>
            <p className="text-label-sm text-fg font-medium">{row.userName}</p>
            <p className="text-body-xs text-fg-muted">{row.userEmail}</p>
            {row.documentType && (
              <p className="text-body-xs text-fg-disabled mt-0.5">{row.documentType}</p>
            )}
          </div>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'risk',
      header: 'Risk Level',
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <Badge variant={riskLevelConfig[row.riskLevel].variant} size="sm">
            {riskLevelConfig[row.riskLevel].label}
          </Badge>
          <span className="text-body-xs text-fg-muted">Score: {row.riskScore}</span>
        </div>
      ),
      sortable: true,
    },
    {
      id: 'signals',
      header: 'Signals',
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.signals.map((signal) => (
            <span
              key={signal.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-body-xs bg-surface-tertiary text-fg-muted"
              title={signal.description}
            >
              {signalTypeConfig[signal.type].icon}
              {signal.score}
            </span>
          ))}
        </div>
      ),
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
      id: 'flaggedAt',
      header: 'Flagged',
      cell: ({ row }) => (
        <span className="text-body-sm text-fg-muted">
          {formatRelativeTime(row.flaggedAt)}
        </span>
      ),
      sortable: true,
    },
  ]

  // Row actions
  const rowActions: RowAction<FlaggedItem>[] = [
    {
      id: 'view',
      label: 'View Details',
      onClick: (item) =>
        setReviewModal({ open: true, item }),
    },
    {
      id: 'approve',
      label: 'Approve',
      onClick: (item) =>
        setReviewModal({ open: true, item, action: 'approve' }),
      hidden: (item) => item.status !== 'pending',
    },
    {
      id: 'reject',
      label: 'Reject',
      onClick: (item) =>
        setReviewModal({ open: true, item, action: 'reject' }),
      hidden: (item) => item.status !== 'pending',
      variant: 'danger',
    },
    {
      id: 'escalate',
      label: 'Escalate',
      onClick: (item) =>
        setReviewModal({ open: true, item, action: 'escalate' }),
      hidden: (item) => item.status !== 'pending',
    },
  ]

  // Error state
  if (error && !isLoading) {
    return (
      <div className="py-16 text-center">
        <div className="w-16 h-16 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load fraud queue</h3>
        <p className="text-body-md text-fg-muted mb-6">
          {(() => {
            if (!error) return 'An error occurred'
            if (typeof error === 'object' && error !== null && 'message' in error) {
              return String((error as { message: unknown }).message)
            }
            return 'An error occurred'
          })()}
        </p>
        <Button variant="secondary" onClick={() => {
          // refetch is a function from useQuery that returns a Promise
          const doRefetch = refetch as (() => Promise<unknown>) | undefined
          if (doRefetch) {
            void doRefetch()
          }
        }}>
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
              Fraud <span className="text-brand">Detection Queue</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Review flagged verifications and documents
            </p>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-label-sm text-fg-muted">
                {selectedIds.length} selected
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setBatchModal({ open: true, action: 'approve' })}
              >
                Batch Approve
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setBatchModal({ open: true, action: 'reject' })}
              >
                Batch Reject
              </Button>
            </div>
          )}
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
              placeholder="Search by user, email, or ID..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              startIcon={<SearchIcon className="w-4 h-4" />}
              aria-label="Search fraud items"
            />
          </div>

          {/* Risk Level Filter */}
          <div className="flex items-center gap-2">
            <label htmlFor="risk-filter" className="text-label-sm text-fg-muted">
              Risk:
            </label>
            <select
              id="risk-filter"
              value={filters.riskLevel}
              onChange={(e) =>
                setFilters((f) => ({ ...f, riskLevel: e.target.value as RiskLevel | 'all' }))
              }
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Levels</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <label htmlFor="status-filter" className="text-label-sm text-fg-muted">
              Status:
            </label>
            <select
              id="status-filter"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value as FraudStatus | 'all' }))
              }
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="escalated">Escalated</option>
            </select>
          </div>

          {/* Signal Type Filter */}
          <div className="flex items-center gap-2">
            <label htmlFor="signal-filter" className="text-label-sm text-fg-muted">
              Signal:
            </label>
            <select
              id="signal-filter"
              value={filters.signalType}
              onChange={(e) =>
                setFilters((f) => ({ ...f, signalType: e.target.value as SignalType | 'all' }))
              }
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Signals</option>
              <option value="velocity">Velocity</option>
              <option value="network">Network</option>
              <option value="document">Document</option>
              <option value="behavioral">Behavioral</option>
            </select>
          </div>
        </div>

        {/* Active filters */}
        {(filters.riskLevel !== 'all' ||
          filters.status !== 'all' ||
          filters.signalType !== 'all' ||
          filters.search) && (
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className="text-body-sm text-fg-muted">Active filters:</span>
            <button
              type="button"
              onClick={() =>
                setFilters({ riskLevel: 'all', status: 'all', signalType: 'all', search: '' })
              }
              className="text-label-sm text-brand hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </section>

      {/* Fraud Queue Table */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <DataTable
          data={filteredItems}
          columns={columns}
          getRowId={(row) => row.id}
          rowActions={rowActions}
          selectable
          hoverable
          isLoading={isLoading}
          emptyMessage="No flagged items found matching your criteria"
          emptyIcon={<ShieldIcon className="w-12 h-12" />}
          onSelectionChange={setSelectedIds}
          onRowClick={(row) => setReviewModal({ open: true, item: row })}
        />

        <div className="mt-4 text-body-sm text-fg-muted">
          Showing {filteredItems.length} of {fraudItems.length} flagged items
        </div>
      </section>

      {/* Review Modal */}
      <Modal
        open={reviewModal.open}
        onClose={() => {
          setReviewModal({ open: false })
          setReviewNotes('')
        }}
        title={reviewModal.item ? `Review: ${reviewModal.item.userName}` : 'Review Item'}
        size="lg"
      >
        {reviewModal.item && (
          <div className="space-y-6">
            {/* Item Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-label-xs text-fg-muted">Type</p>
                <p className="text-body-md text-fg capitalize">{reviewModal.item.type}</p>
              </div>
              <div>
                <p className="text-label-xs text-fg-muted">Risk Level</p>
                <Badge variant={riskLevelConfig[reviewModal.item.riskLevel].variant}>
                  {riskLevelConfig[reviewModal.item.riskLevel].label} ({reviewModal.item.riskScore})
                </Badge>
              </div>
              <div>
                <p className="text-label-xs text-fg-muted">User</p>
                <p className="text-body-md text-fg">{reviewModal.item.userName}</p>
                <p className="text-body-sm text-fg-muted">{reviewModal.item.userEmail}</p>
              </div>
              <div>
                <p className="text-label-xs text-fg-muted">Status</p>
                <Badge variant={statusConfig[reviewModal.item.status].variant}>
                  {statusConfig[reviewModal.item.status].label}
                </Badge>
              </div>
            </div>

            {/* Signals */}
            <div>
              <h3 className="text-label-md text-fg font-medium mb-3">Fraud Signals</h3>
              <div className="space-y-2">
                {reviewModal.item.signals.map((signal) => (
                  <div
                    key={signal.id}
                    className="flex items-start gap-3 p-3 bg-surface-tertiary rounded-lg"
                  >
                    <div className="p-1.5 bg-surface rounded">
                      {signalTypeConfig[signal.type].icon}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-label-sm text-fg">
                          {signalTypeConfig[signal.type].label}
                        </span>
                        <Badge variant="secondary" size="sm">
                          Score: {signal.score}
                        </Badge>
                      </div>
                      <p className="text-body-sm text-fg-muted mt-1">{signal.description}</p>
                      <p className="text-body-xs text-fg-disabled mt-1">
                        {formatRelativeTime(signal.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Review Notes */}
            {reviewModal.item.status === 'pending' && (
              <div>
                <label htmlFor="review-notes" className="text-label-sm text-fg font-medium mb-2 block">
                  Review Notes
                </label>
                <textarea
                  id="review-notes"
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Add notes about your decision..."
                  className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
                />
              </div>
            )}

            {/* Previous Review Info */}
            {reviewModal.item.reviewedAt && (
              <div className="p-3 bg-surface-cream rounded-lg">
                <p className="text-label-xs text-fg-muted">Previous Review</p>
                <p className="text-body-sm text-fg">
                  Reviewed by {reviewModal.item.reviewedBy} on{' '}
                  {formatDate(reviewModal.item.reviewedAt)}
                </p>
                {reviewModal.item.notes && (
                  <p className="text-body-sm text-fg-muted mt-1">{reviewModal.item.notes}</p>
                )}
              </div>
            )}

            {/* Actions */}
            {reviewModal.item.status === 'pending' && (
              <ModalFooter>
                <Button
                  variant="secondary"
                  onClick={() => setReviewModal({ open: false })}
                >
                  Cancel
                </Button>
                <Button
                  variant="warning"
                  onClick={() => handleReview('escalate')}
                  loading={reviewMutation.isPending}
                >
                  Escalate
                </Button>
                <Button
                  variant="danger"
                  onClick={() => handleReview('reject')}
                  loading={reviewMutation.isPending}
                >
                  Reject
                </Button>
                <Button
                  variant="success"
                  onClick={() => handleReview('approve')}
                  loading={reviewMutation.isPending}
                >
                  Approve
                </Button>
              </ModalFooter>
            )}
          </div>
        )}
      </Modal>

      {/* Batch Action Modal */}
      <Modal
        open={batchModal.open}
        onClose={() => setBatchModal({ open: false })}
        title={`Batch ${batchModal.action ? batchModal.action.charAt(0).toUpperCase() + batchModal.action.slice(1) : ''}`}
        size="sm"
      >
        <p className="text-body-md text-fg-muted mb-6">
          Are you sure you want to {batchModal.action} {selectedIds.length} selected items?
        </p>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setBatchModal({ open: false })}>
            Cancel
          </Button>
          <Button
            variant={batchModal.action === 'reject' ? 'danger' : 'primary'}
            onClick={() => batchModal.action && handleBatchAction(batchModal.action)}
            loading={batchMutation.isPending}
          >
            Confirm {batchModal.action}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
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
    hour: '2-digit',
    minute: '2-digit',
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

function isToday(date: Date): boolean {
  const today = new Date()
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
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

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function CriticalIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286zm0 13.036h.008v.008H12v-.008z" />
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

function FlagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function VerifyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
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

function SpeedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
    </svg>
  )
}

function NetworkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
    </svg>
  )
}

function BehaviorIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}
