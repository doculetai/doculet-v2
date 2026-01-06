'use client'

/**
 * Sign Attestation Modal Component
 *
 * Modal for signing an attestation following DDD/CA patterns.
 */

import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useSignAttestation, useAttestation } from '@/lib/react-query/hooks'
import { AlertCircle, PenTool } from 'lucide-react'

interface SignAttestationModalProps {
  isOpen: boolean
  onClose: () => void
  attestationId: string
  onSuccess?: () => void
}

export function SignAttestationModal({
  isOpen,
  onClose,
  attestationId,
  onSuccess,
}: SignAttestationModalProps) {
  const { data: attestation } = useAttestation(attestationId)
  const signAttestation = useSignAttestation()

  const handleConfirm = async () => {
    try {
      await signAttestation.mutateAsync({
        id: attestationId,
        data: {},
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to sign attestation:', error)
    }
  }

  const handleClose = () => {
    if (!signAttestation.isPending) {
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Sign Attestation"
      size="md"
    >
      <div className="space-y-4">
        {/* Info Icon */}
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-brand-primary-subtle rounded-full flex items-center justify-center">
            <PenTool className="w-8 h-8 text-brand" />
          </div>
        </div>

        {/* Confirmation Message */}
        <div className="text-center">
          <h3 className="text-heading-sm text-fg mb-2">
            Sign this attestation?
          </h3>
          {attestation && (
            <p className="text-body-sm text-fg-muted mb-4">
              You are about to sign an attestation request from{' '}
              <span className="font-medium">{attestation.requestedByName}</span>.
            </p>
          )}
        </div>

        <div className="p-4 bg-surface-tertiary rounded-lg">
          <p className="text-body-xs text-fg">
            By signing this attestation, you confirm that you have reviewed the
            document and attest to its authenticity. This action will be
            recorded with your IP address and timestamp.
          </p>
        </div>

        {/* Error Display */}
        {signAttestation.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Signing Failed
              </p>
              <p className="text-body-xs text-status-error">
                {signAttestation.error?.message ||
                  'An error occurred while signing the attestation'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={signAttestation.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleConfirm}
          disabled={signAttestation.isPending}
          loading={signAttestation.isPending}
        >
          Sign Attestation
        </Button>
      </ModalFooter>
    </Modal>
  )
}

