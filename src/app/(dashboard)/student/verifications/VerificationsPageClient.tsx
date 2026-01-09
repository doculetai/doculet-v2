'use client'

/**
 * Verifications Page Client Component
 *
 * Handles client-side interactivity for the verifications page:
 * - Status filtering
 * - Progress tracking
 * - Quick actions (retry, view document)
 *
 * Receives initial data from the server component for fast first render.
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Badge, LoadingState, ErrorState } from '@/interface/components/ui'
import {
  VerificationStepper,
  EmptyState,
  type VerificationStep,
  type VerificationStage,
} from '@/interface/components/student'
import { useMyVerifications } from '@/interface/api/hooks/verifications'
import type { VerificationsPageInitialData } from '@/interface/api/server-actions'
import type { VerificationSummaryDTO } from '@/application/dto'

// ============================================================================
// Types
// ============================================================================

type VerificationStatus = 'pending' | 'in_progress' | 'completed' | 'failed'

interface VerificationRequest {
  id: string
  documentId: string
  documentTitle: string
  documentType: string
  status: VerificationStatus
  currentStage: VerificationStage
  requestedAt: Date
  completedAt?: Date
  steps: VerificationStep[]
}

export interface VerificationsPageClientProps {
  initialData: VerificationsPageInitialData
}

// ============================================================================
// Status Mapping
// ============================================================================

// Map API status to component status
function mapApiStatus(apiStatus: string): VerificationStatus {
  const statusMap: Record<string, VerificationStatus> = {
    'pending': 'pending',
    'in_progress': 'in_progress',
    'processing': 'in_progress',
    'passed': 'completed',
    'fully_verified': 'completed',
    'completed': 'completed',
    'failed': 'failed',
    'expired': 'failed',
    'manual_review': 'in_progress',
    'pre_verified': 'in_progress',
    'awaiting_bank': 'in_progress',
  }
  return statusMap[apiStatus] || 'pending'
}

// Map API status to verification stage
function mapApiStatusToStage(apiStatus: string): VerificationStage {
  const stageMap: Record<string, VerificationStage> = {
    'pending': 'submitted',
    'processing': 'document_check',
    'pre_verified': 'ai_analysis',
    'awaiting_bank': 'ai_analysis',
    'manual_review': 'manual_review',
    'passed': 'completed',
    'fully_verified': 'completed',
    'completed': 'completed',
    'failed': 'document_check',
    'expired': 'document_check',
  }
  return stageMap[apiStatus] || 'submitted'
}

// Generate verification steps from status
function generateSteps(apiStatus: string): VerificationStep[] {
  const currentStage = mapApiStatusToStage(apiStatus)
  const componentStatus = mapApiStatus(apiStatus)
  const stages: VerificationStage[] = ['submitted', 'document_check', 'ai_analysis', 'manual_review', 'completed']
  const currentIndex = stages.indexOf(currentStage)

  return stages.map((stage, index) => {
    let stepStatus: 'pending' | 'in_progress' | 'completed' | 'failed' = 'pending'

    if (index < currentIndex) {
      stepStatus = 'completed'
    } else if (index === currentIndex) {
      stepStatus = componentStatus === 'failed' ? 'failed' : (componentStatus === 'completed' ? 'completed' : 'in_progress')
    }

    return {
      stage,
      status: stepStatus,
      label: stage.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      ...(stepStatus === 'completed' && { completedAt: new Date() }),
    }
  })
}

// Transform API response to component format
function transformVerification(dto: VerificationSummaryDTO): VerificationRequest {
  const status = mapApiStatus(dto.status)
  return {
    id: dto.id,
    documentId: dto.documentId,
    documentTitle: `Document ${dto.documentId.slice(0, 8)}`, // TODO: Fetch document details
    documentType: dto.tier || 'Document',
    status,
    currentStage: mapApiStatusToStage(dto.status),
    requestedAt: new Date(dto.createdAt),
    completedAt: dto.completedAt ? new Date(dto.completedAt) : undefined,
    steps: generateSteps(dto.status),
  }
}

// ============================================================================
// Status Configuration
// ============================================================================

const statusConfig: Record<VerificationStatus, { label: string; variant: 'success' | 'warning' | 'secondary' | 'danger' }> = {
  completed: { label: 'Completed', variant: 'success' },
  in_progress: { label: 'In Progress', variant: 'warning' },
  pending: { label: 'Pending', variant: 'secondary' },
  failed: { label: 'Failed', variant: 'danger' },
}

type FilterStatus = 'all' | VerificationStatus

const statusFilters: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
]

// ============================================================================
// Verifications Page Client Component
// ============================================================================

export function VerificationsPageClient({ initialData }: VerificationsPageClientProps) {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // Fetch verifications from API
  const { data: verificationsData, isLoading, error, refetch } = useMyVerifications()

  // Transform API data to component format
  const verifications = useMemo(() => {
    if (!verificationsData?.items) return []
    return verificationsData.items.map(transformVerification)
  }, [verificationsData])

  // Filter verifications
  const filteredVerifications = useMemo(() => {
    if (statusFilter === 'all') return verifications
    return verifications.filter((v) => v.status === statusFilter)
  }, [statusFilter, verifications])

  // Stats from initial data or calculated from verifications
  const stats = useMemo(() => {
    if (initialData.statistics) {
      return initialData.statistics
    }
    return {
      total: verifications.length,
      completed: verifications.filter((v) => v.status === 'completed').length,
      inProgress: verifications.filter((v) => v.status === 'in_progress').length,
      pending: verifications.filter((v) => v.status === 'pending').length,
      failed: verifications.filter((v) => v.status === 'failed').length,
    }
  }, [initialData.statistics, verifications])

  // Handle loading state
  if (isLoading) {
    return (
      <LoadingState
        message="Loading verifications..."
        fullPage
      />
    )
  }

  // Handle error state
  if (error) {
    return (
      <ErrorState
        title="Failed to load verifications"
        message={error instanceof Error ? error.message : 'An unexpected error occurred'}
        onRetry={() => { refetch() }}
        fullPage
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl text-fg">Verifications</h1>
          <p className="text-body-md text-fg-muted mt-1">
            {stats.total} total · {stats.completed} completed · {stats.inProgress + stats.pending} in progress
          </p>
        </div>
        <Link href="/student/documents/upload">
          <Button variant="primary" size="lg">
            <PlusIcon className="w-4 h-4 mr-2" />
            New Verification
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={<CheckCircleIcon className="w-5 h-5" />}
          color="success"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          icon={<ClockIcon className="w-5 h-5" />}
          color="warning"
        />
        <StatCard
          label="Pending"
          value={stats.pending}
          icon={<QueueIcon className="w-5 h-5" />}
          color="secondary"
        />
        <StatCard
          label="Failed"
          value={stats.failed}
          icon={<XCircleIcon className="w-5 h-5" />}
          color="error"
        />
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
          className="
            px-4 py-2.5
            bg-surface text-fg text-body-md
            border border-border-light rounded-lg
            focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
            transition-colors
          "
        >
          {statusFilters.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>
      </div>

      {/* Verifications List */}
      {filteredVerifications.length > 0 ? (
        <div className="space-y-4">
          {filteredVerifications.map((verification, index) => {
            const statusInfo = statusConfig[verification.status]
            const isExpanded = expandedId === verification.id

            return (
              <article
                key={verification.id}
                className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden animate-fade-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Header */}
                <div
                  className="p-5 cursor-pointer hover:bg-surface-hover transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : verification.id)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-label-md text-fg font-medium truncate">
                          {verification.documentTitle}
                        </h3>
                        <Badge variant={statusInfo.variant} size="sm">
                          {statusInfo.label}
                        </Badge>
                      </div>
                      <p className="text-body-sm text-fg-muted">
                        {verification.documentType} · Requested {formatRelativeTime(verification.requestedAt)}
                      </p>
                    </div>

                    {/* Compact Progress */}
                    <div className="hidden sm:block">
                      <VerificationStepper
                        steps={verification.steps}
                        currentStage={verification.currentStage}
                        variant="compact"
                        className="w-48"
                      />
                    </div>

                    {/* Expand Icon */}
                    <button
                      type="button"
                      className={`
                        p-2 rounded-lg hover:bg-surface-tertiary transition-all
                        ${isExpanded ? 'rotate-180' : ''}
                      `}
                    >
                      <ChevronDownIcon className="w-5 h-5 text-fg-muted" />
                    </button>
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-border-light pt-5 animate-fade-up">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Full Stepper */}
                      <div>
                        <h4 className="text-label-sm text-fg-muted mb-4">Verification Progress</h4>
                        <VerificationStepper
                          steps={verification.steps}
                          currentStage={verification.currentStage}
                          variant="expanded"
                        />
                      </div>

                      {/* Actions */}
                      <div className="space-y-4">
                        <h4 className="text-label-sm text-fg-muted">Actions</h4>
                        <div className="flex flex-wrap gap-3">
                          <Link href={`/student/documents/${verification.documentId}`}>
                            <Button variant="secondary" size="sm">
                              <DocumentIcon className="w-4 h-4 mr-2" />
                              View Document
                            </Button>
                          </Link>
                          {verification.status === 'failed' && (
                            <Button variant="primary" size="sm">
                              <RefreshIcon className="w-4 h-4 mr-2" />
                              Retry Verification
                            </Button>
                          )}
                          {verification.status === 'completed' && (
                            <Button variant="primary" size="sm">
                              <ShareIcon className="w-4 h-4 mr-2" />
                              Create Share Link
                            </Button>
                          )}
                        </div>

                        {/* Metadata */}
                        <div className="p-4 bg-surface-tertiary rounded-lg">
                          <dl className="space-y-2 text-body-sm">
                            <div className="flex justify-between">
                              <dt className="text-fg-muted">Request ID</dt>
                              <dd className="text-fg font-medium">#{verification.id.padStart(6, '0')}</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-fg-muted">Requested</dt>
                              <dd className="text-fg">{formatDateTime(verification.requestedAt)}</dd>
                            </div>
                            {verification.completedAt && (
                              <div className="flex justify-between">
                                <dt className="text-fg-muted">Completed</dt>
                                <dd className="text-fg">{formatDateTime(verification.completedAt)}</dd>
                              </div>
                            )}
                          </dl>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          variant="verifications"
          actionLabel="Upload a document"
          actionHref="/student/documents/upload"
        />
      )}
    </div>
  )
}

// ============================================================================
// Stat Card Component
// ============================================================================

interface StatCardProps {
  label: string
  value: number
  icon: React.ReactNode
  color: 'success' | 'warning' | 'secondary' | 'error'
}

function StatCard({ label, value, icon, color }: StatCardProps) {
  const colorClasses = {
    success: 'bg-success-bg text-success',
    warning: 'bg-warning-bg text-warning',
    secondary: 'bg-surface-tertiary text-fg-muted',
    error: 'bg-error-bg text-error',
  }

  return (
    <div className="p-4 bg-surface rounded-xl border border-border-light shadow-card">
      <div className="flex items-center gap-3">
        <span className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </span>
        <div>
          <p className="text-display-sm text-fg font-semibold">{value}</p>
          <p className="text-label-xs text-fg-muted">{label}</p>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })
}

function formatDateTime(date: Date): string {
  return date.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ============================================================================
// Icons
// ============================================================================

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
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

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function QueueIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
    </svg>
  )
}

function XCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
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

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
    </svg>
  )
}
