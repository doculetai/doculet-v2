'use client'

/**
 * Terminate Sponsorship Modal Component
 *
 * Confirmation modal for terminating a sponsorship following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useTerminateSponsorship, useSponsorship } from '@/lib/react-query/hooks'
import { AlertTriangle } from 'lucide-react'

interface TerminateSponsorshipModalProps {
  isOpen: boolean
  onClose: () => void
  sponsorshipId: string
  onSuccess?: () => void
}

export function TerminateSponsorshipModal({
  isOpen,
  onClose,
  sponsorshipId,
  onSuccess,
}: TerminateSponsorshipModalProps) {
  const [reason, setReason] = useState('')
  const { data: sponsorship } = useSponsorship(sponsorshipId)
  const terminateSponsorship = useTerminateSponsorship()

  const handleConfirm = async () => {
    try {
      await terminateSponsorship.mutateAsync({
        sponsorshipId,
        reason: reason.trim() || undefined,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to terminate sponsorship:', error)
    }
  }

  const handleClose = () => {
    if (!terminateSponsorship.isPending) {
      setReason('')
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Terminate Sponsorship"
      size="md"
    >
      <div className="space-y-4">
        {/* Warning Icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-status-warning-subtle rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-status-warning" />
          </div>
        </div>

        {/* Warning Message */}
        <div className="text-center">
          <h3 className="text-heading-sm text-fg mb-2">
            Are you sure you want to terminate this sponsorship?
          </h3>
          {sponsorship && (
            <p className="text-body-sm text-fg-muted mb-4">
              You are about to terminate the sponsorship for{' '}
              <span className="font-medium">
                {sponsorship.student?.name || sponsorship.studentId}
              </span>
              . This will immediately stop all credit allocations.
            </p>
          )}
          <div className="p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
            <p className="text-body-xs text-fg">
              <strong>Warning:</strong> This action cannot be undone. The student
              will be notified and any remaining credits will be frozen.
            </p>
          </div>
        </div>

        {/* Reason (Optional) */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Reason for Termination (Optional)
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please provide a reason for terminating this sponsorship..."
            rows={3}
            maxLength={500}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
          <p className="text-body-xs text-fg-muted mt-1">
            {reason.length}/500 characters
          </p>
        </div>

        {/* Error Display */}
        {terminateSponsorship.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Termination Failed
              </p>
              <p className="text-body-xs text-status-error">
                {terminateSponsorship.error?.message ||
                  'An error occurred while terminating the sponsorship'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={terminateSponsorship.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={terminateSponsorship.isPending}
          loading={terminateSponsorship.isPending}
        >
          Terminate Sponsorship
        </Button>
      </ModalFooter>
    </Modal>
  )
}

