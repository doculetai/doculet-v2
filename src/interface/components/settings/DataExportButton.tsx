'use client'

/**
 * Data Export Button Component
 *
 * GDPR-compliant data export functionality.
 */

import { useState } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { SettingsSection } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export interface DataExportButtonProps {
  /** Callback to request data export */
  onRequestExport?: () => Promise<{ estimatedTime: string }>
  /** Whether an export is already pending */
  exportPending?: boolean
  /** Estimated completion time for pending export */
  pendingExportEstimate?: string
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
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

// ============================================================================
// Data Export Button Component
// ============================================================================

export function DataExportButton({
  onRequestExport,
  exportPending = false,
  pendingExportEstimate,
  className,
}: DataExportButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [estimatedTime, setEstimatedTime] = useState<string | null>(null)

  const handleExport = async () => {
    setIsLoading(true)
    setError(null)
    setSuccess(false)

    try {
      if (onRequestExport) {
        const result = await onRequestExport()
        setEstimatedTime(result.estimatedTime)
      } else {
        // Mock response
        setEstimatedTime('24 hours')
      }
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request data export')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <SettingsSection
      title="Export Your Data"
      description="Download a copy of all your data stored on Doculet in a machine-readable format. This includes your profile, documents, verifications, and activity history."
      className={className}
    >
      <div className="space-y-4">
        {/* Data Categories */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Profile', icon: '👤' },
            { label: 'Documents', icon: '📄' },
            { label: 'Verifications', icon: '✓' },
            { label: 'Activity', icon: '📊' },
          ].map((category) => (
            <div
              key={category.label}
              className="p-3 rounded-lg bg-surface-tertiary/50 text-center"
            >
              <span className="text-xl">{category.icon}</span>
              <p className="text-label-xs text-fg-muted mt-1">{category.label}</p>
            </div>
          ))}
        </div>

        {/* Status Messages */}
        {exportPending && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-info-bg border border-info/20">
            <ClockIcon className="w-5 h-5 text-info flex-shrink-0" />
            <div>
              <p className="text-body-sm text-info font-medium">Export in progress</p>
              <p className="text-body-xs text-fg-muted mt-0.5">
                Your data export is being prepared. {pendingExportEstimate && `Estimated completion: ${pendingExportEstimate}`}
              </p>
            </div>
          </div>
        )}

        {success && estimatedTime && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-success-bg border border-success/20">
            <ClockIcon className="w-5 h-5 text-success flex-shrink-0" />
            <div>
              <p className="text-body-sm text-success font-medium">Export requested</p>
              <p className="text-body-xs text-fg-muted mt-0.5">
                You will receive an email with a download link within {estimatedTime}.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 p-4 rounded-lg bg-error-bg border border-error/20">
            <p className="text-body-sm text-error">{error}</p>
          </div>
        )}

        {/* Export Button */}
        <div className="flex items-center justify-between pt-2">
          <p className="text-body-xs text-fg-muted">
            Export format: JSON (machine-readable)
          </p>
          <Button
            onClick={handleExport}
            loading={isLoading}
            disabled={exportPending}
            startIcon={<DownloadIcon className="w-4 h-4" />}
          >
            {exportPending ? 'Export Pending' : 'Request Export'}
          </Button>
        </div>
      </div>
    </SettingsSection>
  )
}

DataExportButton.displayName = 'DataExportButton'

export default DataExportButton
