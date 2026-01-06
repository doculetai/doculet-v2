'use client'

/**
 * Reject Attestation Modal Component
 *
 * Modal for rejecting an attestation following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useRejectAttestation, useAttestation } from '@/lib/react-query/hooks'
import { AlertTriangle } from 'lucide-react'

interface RejectAttestationModalProps {
  isOpen: boolean
  onClose: () => void
  attestationId: string
  onSuccess?: () => void
}

export function RejectAttestationModal({
  isOpen,
  onClose,
  attestationId,
  onSuccess,
}: RejectAttestationModalProps) {
  const [reason, setReason] = useState('')
  const { data: attestation } = useAttestation(attestationId)
  const rejectAttestation = useRejectAttestation()

  const handleConfirm = async () => {
    if (!reason.trim()) {
      return
    }

    try {
      await rejectAttestation.mutateAsync({
        id: attestationId,
        data: {
          reason: reason.trim(),
        },
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to reject attestation:', error)
    }
  }

  const handleClose = () => {
    if (!rejectAttestation.isPending) {
      setReason('')
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Reject Attestation"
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
            Reject this attestation request?
          </h3>
          {attestation && (
            <p className="text-body-sm text-fg-muted mb-4">
              You are about to reject an attestation request from{' '}
              <span className="font-medium">{attestation.requestedByName}</span>.
            </p>
          )}
        </div>

        {/* Reason */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Reason for Rejection <span className="text-status-error">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please provide a reason for rejecting this attestation..."
            rows={4}
            required
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
        </div>

        {/* Error Display */}
        {rejectAttestation.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Rejection Failed
              </p>
              <p className="text-body-xs text-status-error">
                {rejectAttestation.error?.message ||
                  'An error occurred while rejecting the attestation'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={rejectAttestation.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={rejectAttestation.isPending || !reason.trim()}
          loading={rejectAttestation.isPending}
        >
          Reject Attestation
        </Button>
      </ModalFooter>
    </Modal>
  )
}

