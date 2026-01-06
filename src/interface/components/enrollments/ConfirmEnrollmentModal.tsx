'use client'

/**
 * Confirm Enrollment Modal Component
 *
 * Confirmation modal for confirming an enrollment following DDD/CA patterns.
 */

import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useConfirmEnrollment, useEnrollment } from '@/lib/react-query/hooks'
import { CheckCircle, AlertCircle } from 'lucide-react'

interface ConfirmEnrollmentModalProps {
  isOpen: boolean
  onClose: () => void
  enrollmentId: string
  onSuccess?: () => void
}

export function ConfirmEnrollmentModal({
  isOpen,
  onClose,
  enrollmentId,
  onSuccess,
}: ConfirmEnrollmentModalProps) {
  const { data: enrollment } = useEnrollment(enrollmentId)
  const confirmEnrollment = useConfirmEnrollment()

  const handleConfirm = async () => {
    try {
      await confirmEnrollment.mutateAsync({
        id: enrollmentId,
      })
      onClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to confirm enrollment:', error)
    }
  }

  const handleClose = () => {
    if (!confirmEnrollment.isPending) {
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Confirm Enrollment"
      size="md"
    >
      <div className="space-y-4">
        {/* Info Icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-brand-primary-subtle rounded-full flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-brand" />
          </div>
        </div>

        {/* Confirmation Message */}
        <div className="text-center">
          <h3 className="text-heading-sm text-fg mb-2">
            Confirm your enrollment?
          </h3>
          {enrollment && (
            <p className="text-body-sm text-fg-muted mb-4">
              You are about to confirm your enrollment in{' '}
              <span className="font-medium">{enrollment.programName}</span> at{' '}
              <span className="font-medium">{enrollment.universityName}</span>.
            </p>
          )}
          <div className="p-4 bg-surface-tertiary rounded-lg text-left">
            <p className="text-body-xs text-fg mb-2">
              <strong>By confirming:</strong>
            </p>
            <ul className="text-body-xs text-fg-muted space-y-1 list-disc list-inside">
              <li>Your enrollment will be activated</li>
              <li>You will gain access to program resources</li>
              <li>You commit to the program requirements</li>
            </ul>
          </div>
        </div>

        {/* Error Display */}
        {confirmEnrollment.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Confirmation Failed
              </p>
              <p className="text-body-xs text-status-error">
                {confirmEnrollment.error?.message ||
                  'An error occurred while confirming the enrollment'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={confirmEnrollment.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleConfirm}
          disabled={confirmEnrollment.isPending}
          loading={confirmEnrollment.isPending}
        >
          Confirm Enrollment
        </Button>
      </ModalFooter>
    </Modal>
  )
}

