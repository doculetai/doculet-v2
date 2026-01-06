'use client'

/**
 * Verification Timeline
 *
 * A visual timeline showing recent verification activity with
 * status indicators and document details.
 */

export type VerificationTimelineStatus =
  | 'completed'
  | 'in_progress'
  | 'pending'
  | 'failed'

export interface VerificationTimelineItem {
  id: string
  documentName: string
  documentType: string
  status: VerificationTimelineStatus
  timestamp: Date
  trustScore?: number
  message?: string
}

export interface VerificationTimelineProps {
  items: VerificationTimelineItem[]
  maxItems?: number
  className?: string
}

export function VerificationTimeline({
  items,
  maxItems = 5,
  className = '',
}: VerificationTimelineProps) {
  const displayItems = items.slice(0, maxItems)

  const getStatusConfig = (status: VerificationTimelineStatus) => {
    switch (status) {
      case 'completed':
        return {
          color: 'var(--status-success)',
          bgColor: 'var(--status-success-bg)',
          icon: (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          ),
          label: 'Verified',
        }
      case 'in_progress':
        return {
          color: 'var(--status-info)',
          bgColor: 'var(--status-info-bg)',
          icon: (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          ),
          label: 'In Progress',
        }
      case 'pending':
        return {
          color: 'var(--status-warning)',
          bgColor: 'var(--status-warning-bg)',
          icon: (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
            </svg>
          ),
          label: 'Pending',
        }
      case 'failed':
        return {
          color: 'var(--status-error)',
          bgColor: 'var(--status-error-bg)',
          icon: (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          ),
          label: 'Failed',
        }
    }
  }

  const formatTimestamp = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} min ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString('en-NG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getDocTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      bank_statement: 'Bank Statement',
      id_document: 'ID Document',
      transcript: 'Transcript',
      academic: 'Academic',
      employment_letter: 'Employment',
      utility_bill: 'Utility Bill',
    }
    return labels[type] || type
  }

  if (displayItems.length === 0) {
    return (
      <div className={`bg-surface rounded-xl border border-border-light p-6 ${className}`}>
        <div className="text-center py-8">
          <div className="w-12 h-12 rounded-full bg-surface-tertiary flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-fg-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-body-sm text-fg-muted">No verification activity yet</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-surface rounded-xl border border-border-light overflow-hidden ${className}`}>
      <div className="px-5 py-4 border-b border-border-light">
        <h3 className="text-heading-sm text-fg">Verification Activity</h3>
      </div>

      <div className="divide-y divide-border-light">
        {displayItems.map((item, index) => {
          const config = getStatusConfig(item.status)

          return (
            <div
              key={item.id}
              className="px-5 py-4 hover:bg-surface-hover transition-colors animate-fade-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start gap-4">
                {/* Status indicator */}
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{
                    backgroundColor: config.bgColor,
                    color: config.color,
                  }}
                >
                  {config.icon}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-body-sm text-fg font-medium truncate">
                        {item.documentName}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-label-xs text-fg-muted">
                          {getDocTypeLabel(item.documentType)}
                        </span>
                        <span className="w-1 h-1 rounded-full bg-border-medium" />
                        <span
                          className="text-label-xs font-medium"
                          style={{ color: config.color }}
                        >
                          {config.label}
                        </span>
                      </div>
                    </div>
                    <span className="text-label-xs text-fg-muted whitespace-nowrap">
                      {formatTimestamp(item.timestamp)}
                    </span>
                  </div>

                  {/* Trust score badge for completed */}
                  {item.status === 'completed' && item.trustScore && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-success-bg">
                      <svg className="w-3.5 h-3.5 text-success" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span className="text-label-xs text-success font-medium">
                        +{item.trustScore} trust points
                      </span>
                    </div>
                  )}

                  {/* Message for failed */}
                  {item.status === 'failed' && item.message && (
                    <p className="mt-2 text-body-xs text-error">
                      {item.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {items.length > maxItems && (
        <div className="px-5 py-3 border-t border-border-light bg-surface-tertiary">
          <button
            type="button"
            className="text-label-sm text-brand hover:text-brand-hover transition-colors w-full text-center"
          >
            View all activity ({items.length} total)
          </button>
        </div>
      )}
    </div>
  )
}
