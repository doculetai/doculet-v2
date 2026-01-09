'use client'

/**
 * Disbursements Page
 *
 * Manage credit disbursements to sponsored students.
 */

import { useState, useMemo } from 'react'
import { Button, Card, CardContent, Badge, Input, LoadingState, ErrorState } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import { useSponsorDisbursements, type SponsorDisbursement } from '@/lib/react-query/hooks'
import { useCreateDisbursement, useSponsoredStudents } from '@/interface/api/hooks'
import {
  DollarSign,
  User,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'

// ============================================================================
// Types
// ============================================================================

type DisbursementStatus = 'pending' | 'approved' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'refunded'

// ============================================================================
// Components
// ============================================================================

function DisbursementItem({ disbursement }: { disbursement: SponsorDisbursement }) {
  const defaultConfig = { icon: Clock, label: 'Pending', variant: 'warning' as const }
  const statusConfig: Record<string, { icon: typeof Clock; label: string; variant: 'warning' | 'success' | 'danger' | 'secondary' | 'info' }> = {
    pending: defaultConfig,
    approved: { icon: CheckCircle2, label: 'Approved', variant: 'success' },
    processing: { icon: Clock, label: 'Processing', variant: 'info' },
    completed: { icon: CheckCircle2, label: 'Completed', variant: 'success' },
    failed: { icon: XCircle, label: 'Failed', variant: 'danger' },
    cancelled: { icon: XCircle, label: 'Cancelled', variant: 'secondary' },
    refunded: { icon: XCircle, label: 'Refunded', variant: 'secondary' },
  }

  const config = statusConfig[disbursement.status] ?? defaultConfig
  const StatusIcon = config.icon

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-5 h-5 text-brand" />
              <h4 className="font-medium text-fg">
                ₦{(disbursement.amount / 100).toLocaleString()} credits
              </h4>
            </div>
            <div className="flex items-center gap-4 text-body-sm text-fg-muted mb-3">
              <span className="flex items-center gap-1">
                <User className="w-4 h-4" />
                {disbursement.studentName}
              </span>
              <span>{formatDistanceToNow(new Date(disbursement.createdAt), { addSuffix: true })}</span>
            </div>
            <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
              <StatusIcon className="w-3 h-3" />
              {config.label}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main Component
// ============================================================================

// ============================================================================
// Create Disbursement Modal
// ============================================================================

function CreateDisbursementModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  const [recipientId, setRecipientId] = useState('')
  const [amount, setAmount] = useState('')
  const [purpose, setPurpose] = useState<'tuition' | 'accommodation' | 'living_expenses' | 'books' | 'travel' | 'other'>('tuition')
  const [purposeDescription, setPurposeDescription] = useState('')
  const [notes, setNotes] = useState('')
  const [sponsorshipId, setSponsorshipId] = useState('')

  const { data: studentsData } = useSponsoredStudents(1, 100)
  const students = studentsData?.items ?? []

  const createDisbursement = useCreateDisbursement()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const amountKobo = Math.round(parseFloat(amount) * 100)
    if (isNaN(amountKobo) || amountKobo <= 0) {
      alert('Please enter a valid amount')
      return
    }

    if (!recipientId) {
      alert('Please select a student')
      return
    }

    try {
      await createDisbursement.mutateAsync({
        recipientId,
        amountKobo,
        currency: 'NGN',
        purpose,
        recipientType: 'student',
        sponsorshipId: sponsorshipId || undefined,
        purposeDescription: purposeDescription || undefined,
        notes: notes || undefined,
      })
      onClose()
      // Reset form
      setRecipientId('')
      setAmount('')
      setPurpose('tuition')
      setPurposeDescription('')
      setNotes('')
      setSponsorshipId('')
    } catch (error) {
      console.error('Failed to create disbursement:', error)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-surface-primary rounded-lg shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-heading-lg font-semibold text-fg">Create New Disbursement</h2>
          <button
            onClick={onClose}
            className="text-fg-muted hover:text-fg"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Student *
            </label>
            <select
              value={recipientId}
              onChange={(e) => {
                setRecipientId(e.target.value)
                // Auto-select sponsorship if available
                const student = students.find((s) => s.id === e.target.value)
                if (student?.sponsorshipId) {
                  setSponsorshipId(student.sponsorshipId)
                }
              }}
              className="w-full px-3 py-2 border border-border rounded-lg bg-surface-primary text-fg"
              required
            >
              <option value="">Select a student</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name} ({student.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Amount (₦) *
            </label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Purpose *
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as any)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-surface-primary text-fg"
              required
            >
              <option value="tuition">Tuition</option>
              <option value="accommodation">Accommodation</option>
              <option value="living_expenses">Living Expenses</option>
              <option value="books">Books</option>
              <option value="travel">Travel</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Purpose Description
            </label>
            <Input
              type="text"
              value={purposeDescription}
              onChange={(e) => setPurposeDescription(e.target.value)}
              placeholder="Optional description"
              maxLength={500}
            />
          </div>

          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes"
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-lg bg-surface-primary text-fg"
              maxLength={1000}
            />
          </div>

          <div className="flex items-center gap-4 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={createDisbursement.isPending}
            >
              {createDisbursement.isPending ? 'Creating...' : 'Create Disbursement'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function DisbursementsPage() {
  const [filter, setFilter] = useState<DisbursementStatus | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  // Fetch disbursements from API
  const {
    data: disbursementsData,
    isLoading,
    error,
  } = useSponsorDisbursements(
    filter !== 'all' ? { status: filter } : undefined,
    1,
    100
  )

  // Map API data to page format
  const disbursements = useMemo(() => {
    if (!disbursementsData?.items) return []
    return disbursementsData.items
  }, [disbursementsData])

  // Filter disbursements locally for search
  const filteredDisbursements = useMemo(() => {
    return disbursements.filter((disb) => {
      if (searchQuery && !disb.studentName.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false
      }
      return true
    })
  }, [disbursements, searchQuery])

  // Calculate stats
  const totalDisbursed = useMemo(() => {
    return disbursements
      .filter((d) => d.status === 'completed')
      .reduce((sum, d) => sum + d.amount, 0) / 100 // Convert from kobo
  }, [disbursements])

  const pendingAmount = useMemo(() => {
    return disbursements
      .filter((d) => d.status === 'pending' || d.status === 'approved' || d.status === 'processing')
      .reduce((sum, d) => sum + d.amount, 0) / 100 // Convert from kobo
  }, [disbursements])

  const filterOptions: { value: DisbursementStatus | 'all'; label: string; count: number }[] = useMemo(() => [
    { value: 'all', label: 'All', count: disbursements.length },
    {
      value: 'completed',
      label: 'Completed',
      count: disbursements.filter((d) => d.status === 'completed').length,
    },
    {
      value: 'pending',
      label: 'Pending',
      count: disbursements.filter((d) => d.status === 'pending').length,
    },
    {
      value: 'failed',
      label: 'Failed',
      count: disbursements.filter((d) => d.status === 'failed').length,
    },
  ], [disbursements])

  // Loading state
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingState />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="py-16 text-center">
        <ErrorState
          message={error instanceof Error ? error.message : 'Failed to load disbursements'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Disbursements</h1>
          <p className="text-body-md text-fg-muted">Manage credit disbursements to students</p>
        </div>
        <Button
          className="flex items-center gap-2"
          onClick={() => setIsCreateModalOpen(true)}
        >
          <Plus className="w-4 h-4" />
          New Disbursement
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <ArrowUpRight className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Disbursed</p>
                <p className="text-heading-md font-semibold text-fg">
                  ₦{totalDisbursed.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-warning-subtle flex items-center justify-center">
                <Clock className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Pending</p>
                <p className="text-heading-md font-semibold text-fg">
                  ₦{pendingAmount.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                type="text"
                placeholder="Search by student name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {filterOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    'px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                    filter === option.value
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                  )}
                >
                  {option.label}
                  <Badge variant="secondary" className="ml-2">
                    {option.count}
                  </Badge>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Disbursements List */}
      {filteredDisbursements.length === 0 ? (
        <EmptyState
          variant="generic"
          title="No disbursements found"
          description={
            filter === 'all'
              ? "You haven't made any disbursements yet."
              : `No ${filter} disbursements found.`
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredDisbursements.map((disbursement) => (
            <DisbursementItem key={disbursement.id} disbursement={disbursement} />
          ))}
        </div>
      )}

      {/* Create Disbursement Modal */}
      <CreateDisbursementModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  )
}

