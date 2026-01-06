'use client'

/**
 * Admin Verifications Queue Page
 *
 * Verification management dashboard with:
 * - Pending verifications needing manual review
 * - Escalated cases
 * - Verification actions (approve, reject, escalate)
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Input } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useVerificationQueue,
  useCompleteVerification,
  useRejectVerification,
} from '@/interface/api/hooks'
import type { VerificationStatusType as ApiVerificationStatus } from '@/domain/verification/value-objects/verification-status'
import type { RiskLevelType as RiskLevel } from '@/domain/shared/value-objects/risk-level'

// ============================================================================
// Types
// ============================================================================

type VerificationPriority = 'low' | 'medium' | 'high' | 'urgent'

// Map risk level to priority
function mapRiskToPriority(risk?: RiskLevel): VerificationPriority {
  if (!risk) return 'low'
  const map: Record<RiskLevel, VerificationPriority> = {
    low: 'low',
    medium: 'medium',
    high: 'high',
    critical: 'urgent',
  }
  return map[risk]
}

// Map API status to UI display (kept for future use)
function _mapStatus(status: ApiVerificationStatus): string {
  const map: Record<ApiVerificationStatus, string> = {
    pending: 'pending',
    in_progress: 'in_progress',
    ai_complete: 'in_progress',
    bank_complete: 'in_progress',
    identity_complete: 'in_progress',
    verified: 'approved',
    rejected: 'rejected',
    expired: 'expired',
    cancelled: 'cancelled',
  }
  return map[status] ?? 'pending'
}
// Export to prevent unused warning
void _mapStatus

// ============================================================================
// Configuration
// ============================================================================

// Status config kept for future use with _mapStatus
const _statusConfig: Record<string, { label: string; variant: Intent }> = {
  pending: { label: 'Pending', variant: 'secondary' },
  in_progress: { label: 'In Progress', variant: 'info' },
  escalated: { label: 'Escalated', variant: 'danger' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  expired: { label: 'Expired', variant: 'secondary' },
  cancelled: { label: 'Cancelled', variant: 'secondary' },
}
void _statusConfig

const priorityConfig: Record<VerificationPriority, { label: string; variant: Intent }> = {
  low: { label: 'Low', variant: 'secondary' },
  medium: { label: 'Medium', variant: 'info' },
  high: { label: 'High', variant: 'warning' },
  urgent: { label: 'Urgent', variant: 'danger' },
}

// ============================================================================
// Verifications Page
// ============================================================================

export default function AdminVerificationsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<VerificationPriority | 'all'>('all')

  // Fetch verification queue from API
  const { data, isLoading, error, refetch } = useVerificationQueue()
  const completeVerification = useCompleteVerification()
  const rejectVerification = useRejectVerification()

  // Memoize verifications to avoid unstable array reference
  const verifications = useMemo(() => data?.items ?? [], [data?.items])

  // Filter verifications
  const filteredVerifications = useMemo(() => {
    return verifications.filter((v) => {
      // PendingReviewDTO items are always pending by definition
      const displayStatus = 'pending'
      const priority = mapRiskToPriority(v.riskLevel)

      const matchesSearch =
        searchQuery === '' ||
        v.userId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.verificationId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.documentId.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesStatus = statusFilter === 'all' || displayStatus === statusFilter
      const matchesPriority = priorityFilter === 'all' || priority === priorityFilter

      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [verifications, searchQuery, statusFilter, priorityFilter])

  // Group by risk level for queue view (all items in queue are pending)
  const escalatedItems = filteredVerifications.filter((v) => v.riskLevel === 'critical')
  const highRiskItems = filteredVerifications.filter((v) => v.riskLevel === 'high')
  const normalItems = filteredVerifications.filter((v) => v.riskLevel !== 'critical' && v.riskLevel !== 'high')

  // Stats from API data
  const verificationStats: StatItem[] = useMemo(() => [
    {
      label: 'Total Queue',
      value: verifications.length,
      icon: <QueueIcon className="w-5 h-5" />,
    },
    {
      label: 'High Risk',
      value: highRiskItems.length,
      icon: <ProgressIcon className="w-5 h-5" />,
    },
    {
      label: 'Escalated',
      value: escalatedItems.length,
      icon: <EscalatedIcon className="w-5 h-5" />,
    },
    {
      label: 'Normal Risk',
      value: normalItems.length,
      icon: <TimeIcon className="w-5 h-5" />,
    },
  ], [verifications.length, highRiskItems.length, escalatedItems.length, normalItems.length])

  // Handle approve
  const handleApprove = async (verificationId: string) => {
    try {
      await completeVerification.mutateAsync({
        verificationId,
        result: {
          stepType: 'manual_review',
          success: true,
          confidence: 1.0,
          errorMessage: null,
        },
        notes: 'Manually approved by admin',
      })
    } catch (err) {
      console.error('Failed to approve verification:', err)
    }
  }

  // Handle reject
  const handleReject = async (verificationId: string) => {
    const reason = prompt('Enter rejection reason:')
    if (!reason) return

    try {
      await rejectVerification.mutateAsync({
        verificationId,
        reason,
      })
    } catch (err) {
      console.error('Failed to reject verification:', err)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-8">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
          <div className="flex gap-3">
            <div className="h-10 w-32 bg-surface-raised rounded animate-pulse" />
            <div className="h-10 w-32 bg-surface-raised rounded animate-pulse" />
          </div>
        </div>
        {/* Stats skeleton */}
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
        {/* Queue skeleton */}
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 bg-surface-raised rounded-xl animate-pulse" />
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
          <EscalatedIcon className="w-8 h-8 text-danger" />
        </div>
        <h3 className="text-heading-md text-fg mb-2">Failed to load queue</h3>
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
              Verification <span className="text-brand">Queue</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Review and process pending verifications
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="secondary" size="md" onClick={() => refetch()}>
              <RefreshIcon className="w-4 h-4 mr-2" />
              Refresh Queue
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={verificationStats} columns={4} />
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search by user or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as VerificationPriority | 'all')}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
      </section>

      {/* Escalated Section */}
      {escalatedItems.length > 0 && (
        <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-heading-md text-fg">Escalated Cases</h2>
            <Badge variant="danger" size="sm">{escalatedItems.length}</Badge>
          </div>
          <div className="space-y-4">
            {escalatedItems.map((item, index) => (
              <VerificationCard
                key={item.verificationId}
                verification={item}
                isEscalated
                onApprove={() => handleApprove(item.verificationId)}
                onReject={() => handleReject(item.verificationId)}
                style={{ animationDelay: `${(index + 6) * 50}ms` }}
              />
            ))}
          </div>
        </section>
      )}

      {/* High Risk Section */}
      {highRiskItems.length > 0 && (
        <section className="animate-fade-up" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-heading-md text-fg">High Risk</h2>
            <Badge variant="warning" size="sm">{highRiskItems.length}</Badge>
          </div>
          <div className="space-y-4">
            {highRiskItems.map((item, index) => (
              <VerificationCard
                key={item.verificationId}
                verification={item}
                onApprove={() => handleApprove(item.verificationId)}
                onReject={() => handleReject(item.verificationId)}
                style={{ animationDelay: `${(index + 8) * 50}ms` }}
              />
            ))}
          </div>
        </section>
      )}

      {/* Normal Risk Section */}
      <section className="animate-fade-up" style={{ animationDelay: '250ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-heading-md text-fg">Pending Review</h2>
          <Badge variant="secondary" size="sm">{normalItems.length}</Badge>
        </div>
        {normalItems.length > 0 ? (
          <div className="space-y-4">
            {normalItems.map((item, index) => (
              <VerificationCard
                key={item.verificationId}
                verification={item}
                onApprove={() => handleApprove(item.verificationId)}
                onReject={() => handleReject(item.verificationId)}
                style={{ animationDelay: `${(index + 10) * 50}ms` }}
              />
            ))}
          </div>
        ) : (
          <div className="bg-surface rounded-xl border border-border-light p-8 text-center">
            <CheckCircleIcon className="w-12 h-12 text-success mx-auto mb-3" />
            <p className="text-body-md text-fg">No pending verifications</p>
            <p className="text-body-sm text-fg-muted">All caught up!</p>
          </div>
        )}
      </section>
    </div>
  )
}

// ============================================================================
// Verification Card
// ============================================================================

interface VerificationCardProps {
  verification: {
    verificationId: string
    documentId: string
    userId: string
    riskLevel: RiskLevel
    fraudSignals: { id: string; signalType: string }[]
    trustScore: number | null
    createdAt: string
    waitingTime: string
  }
  isEscalated?: boolean
  onApprove: () => void
  onReject: () => void
  style?: React.CSSProperties
}

function VerificationCard({ verification, isEscalated, onApprove, onReject, style }: VerificationCardProps) {
  const priority = mapRiskToPriority(verification.riskLevel)

  return (
    <div
      className={`
        bg-surface rounded-xl border shadow-card p-5 animate-fade-up
        ${isEscalated ? 'border-error/30 bg-error-bg/10' : 'border-border-light'}
      `}
      style={style}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <h3 className="text-label-md text-fg font-medium">Manual Review Required</h3>
            <Badge variant="secondary" size="sm" dot>
              Pending
            </Badge>
            <Badge variant={priorityConfig[priority].variant} size="sm">
              {priorityConfig[priority].label}
            </Badge>
          </div>

          {/* Info */}
          <p className="text-body-sm text-fg-muted">
            User ID: <span className="text-fg font-mono text-xs">{verification.userId}</span>
          </p>
          <p className="text-body-sm text-fg-muted">
            Document: <span className="text-fg font-mono text-xs">{verification.documentId}</span>
          </p>

          {/* Trust Score */}
          {verification.trustScore !== null && (
            <div className="mt-2">
              <span className="text-body-sm text-fg-muted">Trust Score: </span>
              <span className={`text-label-sm font-medium ${verification.trustScore >= 80 ? 'text-success' : verification.trustScore >= 50 ? 'text-warning' : 'text-danger'}`}>
                {verification.trustScore}%
              </span>
            </div>
          )}

          {/* Fraud Signals */}
          {verification.fraudSignals.length > 0 && (
            <div className="mt-2">
              <span className="text-body-xs text-fg-muted">Fraud Signals: </span>
              {verification.fraudSignals.map((signal) => (
                <Badge key={signal.id} variant="danger" size="sm" className="mr-1">
                  {signal.signalType}
                </Badge>
              ))}
            </div>
          )}

          {/* Meta Info */}
          <div className="mt-3 flex items-center gap-4 text-body-xs text-fg-muted">
            <span>Waiting: {verification.waitingTime}</span>
            <span>Submitted {formatRelativeTime(new Date(verification.createdAt))}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <Button variant="primary" size="sm" onClick={onApprove}>
            <ReviewIcon className="w-4 h-4 mr-1" />
            Approve
          </Button>
          <Button variant="secondary" size="sm" onClick={onReject}>
            Reject
          </Button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${Math.floor(diffHours / 24)}d ago`
}

// ============================================================================
// Icons
// ============================================================================

function QueueIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
    </svg>
  )
}

function ProgressIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function EscalatedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function TimeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function ReviewIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}
