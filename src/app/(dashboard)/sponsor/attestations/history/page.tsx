'use client'

/**
 * Attestation History Page
 *
 * Historical view of all attestations (signed, approved, rejected).
 */

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent, Badge, Input, ErrorState } from '@/interface/components/ui'
import { EmptyState } from '@/interface/components/student'
import {
  FileText,
  User,
  CheckCircle2,
  Clock,
  XCircle,
  Filter,
  Search,
  ArrowRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatDistanceToNow } from 'date-fns'
import { useSponsorAttestations } from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type AttestationStatus = 'pending' | 'signed' | 'approved' | 'rejected' | 'expired'

interface Attestation {
  id: string
  documentName: string
  studentName: string
  status: AttestationStatus
  createdAt: Date
  signedAt?: Date
  reviewedAt?: Date
}

// ============================================================================
// Mock Data (removed - using API now)
// ============================================================================

// ============================================================================
// Components
// ============================================================================

function AttestationItem({ attestation }: { attestation: Attestation }) {
  const statusConfig = {
    pending: { icon: Clock, label: 'Pending', variant: 'warning' as const },
    signed: { icon: CheckCircle2, label: 'Signed', variant: 'info' as const },
    approved: { icon: CheckCircle2, label: 'Approved', variant: 'success' as const },
    rejected: { icon: XCircle, label: 'Rejected', variant: 'danger' as const },
    expired: { icon: Clock, label: 'Expired', variant: 'secondary' as const },
  }

  const config = statusConfig[attestation.status]
  const StatusIcon = config.icon

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-5 h-5 text-fg-muted" />
              <h4 className="font-medium text-fg">{attestation.documentName}</h4>
            </div>
            <div className="flex items-center gap-4 text-body-sm text-fg-muted mb-3">
              <span className="flex items-center gap-1">
                <User className="w-4 h-4" />
                {attestation.studentName}
              </span>
              <span>{formatDistanceToNow(attestation.createdAt, { addSuffix: true })}</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={config.variant} className="flex items-center gap-1">
                <StatusIcon className="w-3 h-3" />
                {config.label}
              </Badge>
              {attestation.signedAt && (
                <span className="text-body-xs text-fg-muted">
                  Signed {formatDistanceToNow(attestation.signedAt, { addSuffix: true })}
                </span>
              )}
            </div>
          </div>
          <Link href={`/sponsor/attestations/${attestation.id}`}>
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              View
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function AttestationHistoryPage() {
  const [filter, setFilter] = useState<AttestationStatus | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, _setPage] = useState(1)
  const limit = 50

  // Map page status filter to API status
  const apiStatusFilter = useMemo(() => {
    if (filter === 'all') return undefined
    if (filter === 'pending') return 'pending' as const
    if (filter === 'signed') return 'signed' as const
    if (filter === 'approved') return 'approved' as const
    if (filter === 'rejected') return 'rejected' as const
    if (filter === 'expired') return 'expired' as const
    return undefined
  }, [filter])

  // Fetch attestations from API
  const {
    data: attestationsData,
    isLoading,
    error,
  } = useSponsorAttestations(
    {
      status: apiStatusFilter,
    },
    page,
    limit
  )

  // Map API data to page format
  const attestations = useMemo(() => {
    if (!attestationsData?.items) return []
    return attestationsData.items.map((apiAttestation: any) => ({
      id: apiAttestation.id,
      documentName: apiAttestation.documentTitle || 'Unknown Document',
      studentName: apiAttestation.studentName || 'Unknown Student',
      status: apiAttestation.status as AttestationStatus,
      createdAt: new Date(apiAttestation.createdAt),
      signedAt: apiAttestation.signedAt ? new Date(apiAttestation.signedAt) : undefined,
      reviewedAt: undefined, // Not in summary DTO
    }))
  }, [attestationsData])

  // Filter attestations by search query
  const filteredAttestations = useMemo(() => {
    return attestations.filter((att) => {
      const matchesSearch =
        searchQuery === '' ||
        att.documentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        att.studentName.toLowerCase().includes(searchQuery.toLowerCase())
      return matchesSearch
    })
  }, [attestations, searchQuery])

  // Stats
  const filterOptions: { value: AttestationStatus | 'all'; label: string; count: number }[] = useMemo(() => {
    const allAttestations = attestationsData?.items || []
    return [
      { value: 'all', label: 'All', count: allAttestations.length },
      {
        value: 'approved',
        label: 'Approved',
        count: allAttestations.filter((a: any) => a.status === 'approved').length,
      },
      {
        value: 'signed',
        label: 'Signed',
        count: allAttestations.filter((a: any) => a.status === 'signed').length,
      },
      {
        value: 'pending',
        label: 'Pending',
        count: allAttestations.filter((a: any) => a.status === 'pending').length,
      },
      {
        value: 'rejected',
        label: 'Rejected',
        count: allAttestations.filter((a: any) => a.status === 'rejected').length,
      },
    ]
  }, [attestationsData])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl font-semibold text-fg mb-1">Attestation History</h1>
        <p className="text-body-md text-fg-muted">
          View all your attestation requests and their status
        </p>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                type="text"
                placeholder="Search attestations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-fg-muted" />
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

      {/* Loading state */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-surface-tertiary rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {/* Error state */}
      {error && (
        <ErrorState
          title="Failed to load attestations"
          message={error instanceof Error ? error.message : 'An error occurred'}
        />
      )}

      {/* Attestations List */}
      {!isLoading && !error && filteredAttestations.length === 0 ? (
        <EmptyState
          variant="generic"
          title="No attestations found"
          description={
            filter === 'all'
              ? "You haven't created any attestations yet."
              : `No ${filter} attestations found.`
          }
        />
      ) : !isLoading && !error ? (
        <div className="space-y-4">
          {filteredAttestations.map((attestation) => (
            <AttestationItem key={attestation.id} attestation={attestation} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

