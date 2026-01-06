'use client'

/**
 * IncidentTimeline Component
 *
 * Chronological display of incident updates with status badges.
 * Shows investigating, identified, monitoring, and resolved states.
 */

import { cn } from '@/lib/utils'
import {
  AlertTriangle,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Info,
} from 'lucide-react'

interface IncidentUpdate {
  id: string
  status: string
  message: string
  createdAt: string
}

interface Incident {
  id: string
  title: string
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  impact: 'none' | 'minor' | 'major' | 'critical'
  affectedServices: string[]
  startedAt: string
  resolvedAt: string | null
  updates: IncidentUpdate[]
}

interface IncidentTimelineProps {
  incidents: Incident[]
  className?: string
  showEmpty?: boolean
  emptyMessage?: string
}

/**
 * Status badge configuration
 */
const statusConfig = {
  investigating: {
    icon: Search,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
    label: 'Investigating',
  },
  identified: {
    icon: AlertTriangle,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    label: 'Identified',
  },
  monitoring: {
    icon: Eye,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    label: 'Monitoring',
  },
  resolved: {
    icon: CheckCircle2,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    label: 'Resolved',
  },
}

/**
 * Impact badge configuration
 */
const impactConfig = {
  none: {
    icon: Info,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    label: 'No Impact',
  },
  minor: {
    icon: AlertCircle,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
    label: 'Minor Impact',
  },
  major: {
    icon: AlertTriangle,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    label: 'Major Impact',
  },
  critical: {
    icon: XCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    label: 'Critical Impact',
  },
}

/**
 * Format date for display
 */
function formatDateTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * Format relative time
 */
function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} min ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  return formatDateTime(dateString)
}

/**
 * Single incident card
 */
function IncidentCard({ incident }: { incident: Incident }) {
  const status = statusConfig[incident.status]
  const impact = impactConfig[incident.impact]
  const StatusIcon = status.icon
  const ImpactIcon = impact.icon

  return (
    <div
      className="bg-white rounded-xl border p-6"
      style={{ borderColor: 'var(--marketing-border)' }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex-1">
          <h3
            className="text-lg font-semibold mb-1"
            style={{ color: 'var(--marketing-text-primary)' }}
          >
            {incident.title}
          </h3>
          <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--marketing-text-muted)' }}>
            <Clock className="w-4 h-4" />
            <span>Started {formatDateTime(incident.startedAt)}</span>
            {incident.resolvedAt && (
              <>
                <span className="mx-1">-</span>
                <span>Resolved {formatDateTime(incident.resolvedAt)}</span>
              </>
            )}
          </div>
        </div>

        {/* Status badge */}
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border',
            status.bgColor,
            status.color,
            status.borderColor
          )}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          {status.label}
        </span>
      </div>

      {/* Impact and affected services */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium',
            impact.bgColor,
            impact.color
          )}
        >
          <ImpactIcon className="w-3 h-3" />
          {impact.label}
        </span>
        {incident.affectedServices.length > 0 && (
          <>
            <span className="text-gray-300">|</span>
            <span className="text-xs" style={{ color: 'var(--marketing-text-muted)' }}>
              Affected: {incident.affectedServices.join(', ')}
            </span>
          </>
        )}
      </div>

      {/* Updates timeline */}
      {incident.updates.length > 0 && (
        <div className="border-t pt-4" style={{ borderColor: 'var(--marketing-border)' }}>
          <div className="space-y-4">
            {incident.updates.map((update, index) => (
              <div key={update.id} className="flex gap-3">
                {/* Timeline connector */}
                <div className="flex flex-col items-center">
                  <div className="w-2 h-2 rounded-full bg-gray-300" />
                  {index < incident.updates.length - 1 && (
                    <div className="w-px h-full bg-gray-200 min-h-[40px]" />
                  )}
                </div>

                {/* Update content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className="text-xs font-medium px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: 'var(--marketing-bg-light)',
                        color: 'var(--marketing-text-muted)',
                      }}
                    >
                      {update.status}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--marketing-text-muted)' }}>
                      {formatRelativeTime(update.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--marketing-text-primary)' }}>
                    {update.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function IncidentTimeline({
  incidents,
  className,
  showEmpty = true,
  emptyMessage = 'No incidents to display',
}: IncidentTimelineProps) {
  if (incidents.length === 0 && showEmpty) {
    return (
      <div
        className={cn(
          'bg-white rounded-xl border p-8 text-center',
          className
        )}
        style={{ borderColor: 'var(--marketing-border)' }}
      >
        <CheckCircle2
          className="w-12 h-12 mx-auto mb-4"
          style={{ color: 'var(--status-success)' }}
        />
        <p
          className="text-lg font-medium mb-1"
          style={{ color: 'var(--marketing-text-primary)' }}
        >
          All Clear
        </p>
        <p style={{ color: 'var(--marketing-text-muted)' }}>
          {emptyMessage}
        </p>
      </div>
    )
  }

  return (
    <div className={cn('space-y-4', className)}>
      {incidents.map((incident) => (
        <IncidentCard key={incident.id} incident={incident} />
      ))}
    </div>
  )
}

/**
 * Skeleton loader for IncidentTimeline
 */
export function IncidentTimelineSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-4 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-xl border p-6"
          style={{ borderColor: 'var(--marketing-border)' }}
        >
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1">
              <div className="h-5 w-48 bg-gray-200 rounded mb-2" />
              <div className="h-4 w-64 bg-gray-200 rounded" />
            </div>
            <div className="h-6 w-24 bg-gray-200 rounded-full" />
          </div>
          <div className="flex items-center gap-2 mb-4">
            <div className="h-5 w-20 bg-gray-200 rounded" />
            <div className="h-5 w-40 bg-gray-200 rounded" />
          </div>
          <div className="border-t pt-4" style={{ borderColor: 'var(--marketing-border)' }}>
            <div className="space-y-4">
              {[1, 2].map((j) => (
                <div key={j} className="flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-gray-200" />
                  <div className="flex-1">
                    <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
                    <div className="h-4 w-full bg-gray-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default IncidentTimeline
