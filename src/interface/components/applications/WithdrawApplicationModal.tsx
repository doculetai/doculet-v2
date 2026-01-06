'use client'

/**
 * Withdraw Application Modal Component
 *
 * Confirmation modal for withdrawing an application following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useWithdrawApplication, useApplication } from '@/lib/react-query/hooks'
import { AlertTriangle } from 'lucide-react'

interface WithdrawApplicationModalProps {
  isOpen: boolean
  onClose: () => void
  applicationId: string
  onSuccess?: () => void
}

export function WithdrawApplicationModal({
  isOpen,
  onClose,
  applicationId,
  onSuccess,
}: WithdrawApplicationModalProps) {
  const [reason, setReason] = useState('')
  const { data: application } = useApplication(applicationId)
  const withdrawApplication = useWithdrawApplication()

  const handleConfirm = async () => {
    try {
      await withdrawApplication.mutateAsync({
        applicationId,
        reason: reason.trim() || undefined,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to withdraw application:', error)
    }
  }

  const handleClose = () => {
    if (!withdrawApplication.isPending) {
      setReason('')
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Withdraw Application"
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
            Are you sure you want to withdraw this application?
          </h3>
          {application && (
            <p className="text-body-sm text-fg-muted mb-4">
              You are about to withdraw your application for{' '}
              <span className="font-medium">{application.program}</span> at{' '}
              <span className="font-medium">{application.faculty}</span>.
            </p>
          )}
          <div className="p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
            <p className="text-body-xs text-fg">
              <strong>Warning:</strong> This action cannot be undone. Once
              withdrawn, you will need to create a new application if you wish
              to apply again.
            </p>
          </div>
        </div>

        {/* Reason (Optional) */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Reason for Withdrawal (Optional)
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please let us know why you're withdrawing..."
            rows={3}
            maxLength={500}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
          <p className="text-body-xs text-fg-muted mt-1">
            {reason.length}/500 characters
          </p>
        </div>

        {/* Error Display */}
        {withdrawApplication.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Withdrawal Failed
              </p>
              <p className="text-body-xs text-status-error">
                {withdrawApplication.error?.message ||
                  'An error occurred while withdrawing the application'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={withdrawApplication.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={withdrawApplication.isPending}
          loading={withdrawApplication.isPending}
        >
          Withdraw Application
        </Button>
      </ModalFooter>
    </Modal>
  )
}

