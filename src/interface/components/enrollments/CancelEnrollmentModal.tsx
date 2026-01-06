'use client'

/**
 * Cancel Enrollment Modal Component
 *
 * Confirmation modal for cancelling an enrollment following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useCancelEnrollment, useEnrollment } from '@/lib/react-query/hooks'
import { AlertTriangle } from 'lucide-react'

interface CancelEnrollmentModalProps {
  isOpen: boolean
  onClose: () => void
  enrollmentId: string
  onSuccess?: () => void
}

export function CancelEnrollmentModal({
  isOpen,
  onClose,
  enrollmentId,
  onSuccess,
}: CancelEnrollmentModalProps) {
  const [reason, setReason] = useState('')
  const { data: enrollment } = useEnrollment(enrollmentId)
  const cancelEnrollment = useCancelEnrollment()

  const handleConfirm = async () => {
    try {
      await cancelEnrollment.mutateAsync({
        id: enrollmentId,
        data: {
          reason: reason.trim(),
        },
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to cancel enrollment:', error)
    }
  }

  const handleClose = () => {
    if (!cancelEnrollment.isPending) {
      setReason('')
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Cancel Enrollment"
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
            Are you sure you want to cancel this enrollment?
          </h3>
          {enrollment && (
            <p className="text-body-sm text-fg-muted mb-4">
              You are about to cancel your enrollment in{' '}
              <span className="font-medium">{enrollment.programName}</span> at{' '}
              <span className="font-medium">{enrollment.universityName}</span>.
            </p>
          )}
          <div className="p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
            <p className="text-body-xs text-fg">
              <strong>Warning:</strong> This action cannot be undone. You will
              lose access to all program resources and may need to reapply if
              you wish to enroll again.
            </p>
          </div>
        </div>

        {/* Reason */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Reason for Cancellation <span className="text-status-error">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please provide a reason for cancelling this enrollment..."
            rows={4}
            required
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
        </div>

        {/* Error Display */}
        {cancelEnrollment.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Cancellation Failed
              </p>
              <p className="text-body-xs text-status-error">
                {cancelEnrollment.error?.message ||
                  'An error occurred while cancelling the enrollment'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={cancelEnrollment.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={cancelEnrollment.isPending || !reason.trim()}
          loading={cancelEnrollment.isPending}
        >
          Cancel Enrollment
        </Button>
      </ModalFooter>
    </Modal>
  )
}

