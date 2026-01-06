'use client'

/**
 * Submit Application Modal Component
 *
 * Confirmation modal for submitting an application following DDD/CA patterns.
 */

import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useSubmitApplication, useApplication } from '@/lib/react-query/hooks'
import { AlertCircle, CheckCircle } from 'lucide-react'

interface SubmitApplicationModalProps {
  isOpen: boolean
  onClose: () => void
  applicationId: string
  onSuccess?: () => void
}

export function SubmitApplicationModal({
  isOpen,
  onClose,
  applicationId,
  onSuccess,
}: SubmitApplicationModalProps) {
  const { data: application } = useApplication(applicationId)
  const submitApplication = useSubmitApplication()

  const handleConfirm = async () => {
    try {
      await submitApplication.mutateAsync(applicationId)
      onClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to submit application:', error)
    }
  }

  const handleClose = () => {
    if (!submitApplication.isPending) {
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Submit Application"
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
            Ready to submit your application?
          </h3>
          {application && (
            <p className="text-body-sm text-fg-muted mb-4">
              You are about to submit your application for{' '}
              <span className="font-medium">{application.program}</span> at{' '}
              <span className="font-medium">{application.faculty}</span>.
            </p>
          )}
          <div className="p-4 bg-surface-tertiary rounded-lg text-left">
            <p className="text-body-xs text-fg mb-2">
              <strong>Please ensure:</strong>
            </p>
            <ul className="text-body-xs text-fg-muted space-y-1 list-disc list-inside">
              <li>All required documents are uploaded</li>
              <li>All information is accurate and complete</li>
              <li>You have reviewed all details</li>
            </ul>
          </div>
        </div>

        {/* Error Display */}
        {submitApplication.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Submission Failed
              </p>
              <p className="text-body-xs text-status-error">
                {submitApplication.error?.message ||
                  'An error occurred while submitting the application'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={submitApplication.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleConfirm}
          disabled={submitApplication.isPending}
          loading={submitApplication.isPending}
        >
          Submit Application
        </Button>
      </ModalFooter>
    </Modal>
  )
}

