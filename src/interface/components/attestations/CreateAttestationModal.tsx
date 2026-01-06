'use client'

/**
 * Create Attestation Modal Component
 *
 * Modal for creating a new attestation request following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button, Input } from '@/interface/components/ui'
import { useCreateAttestation, useDocuments, useSponsorships } from '@/lib/react-query/hooks'
import { AlertCircle } from 'lucide-react'

interface CreateAttestationModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function CreateAttestationModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateAttestationModalProps) {
  const [sponsorshipId, setSponsorshipId] = useState('')
  const [documentId, setDocumentId] = useState('')
  const [expiresInDays, setExpiresInDays] = useState('7')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const createAttestation = useCreateAttestation()
  const { data: sponsorshipsData } = useSponsorships({ status: 'active' }, 1, 100)
  const { data: documentsData } = useDocuments({ status: 'verified' }, 1, 100)

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!sponsorshipId) {
      newErrors.sponsorshipId = 'Please select a sponsorship'
    }
    if (!documentId) {
      newErrors.documentId = 'Please select a document'
    }
    if (expiresInDays) {
      const days = parseInt(expiresInDays, 10)
      if (isNaN(days) || days < 1 || days > 30) {
        newErrors.expiresInDays = 'Expiry must be between 1 and 30 days'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    try {
      await createAttestation.mutateAsync({
        sponsorshipId,
        documentId,
        expiresInDays: expiresInDays ? parseInt(expiresInDays, 10) : undefined,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to create attestation:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to create attestation',
      })
    }
  }

  const handleClose = () => {
    if (!createAttestation.isPending) {
      setSponsorshipId('')
      setDocumentId('')
      setExpiresInDays('7')
      setErrors({})
      onClose()
    }
  }

  const sponsorships = sponsorshipsData?.items || []
  const documents = documentsData?.items || []

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Request Attestation"
      size="md"
    >
      <div className="space-y-6">
        {/* Sponsorship Selection */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Sponsorship <span className="text-status-error">*</span>
          </label>
          <select
            value={sponsorshipId}
            onChange={(e) => {
              setSponsorshipId(e.target.value)
              setErrors((prev) => ({ ...prev, sponsorshipId: '' }))
            }}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
          >
            <option value="">Select a sponsorship</option>
            {sponsorships.map((sponsorship) => (
              <option key={sponsorship.id} value={sponsorship.id}>
                {sponsorship.sponsor?.name || sponsorship.sponsorId}
              </option>
            ))}
          </select>
          {errors.sponsorshipId && (
            <p className="text-body-xs text-status-error mt-1">
              {errors.sponsorshipId}
            </p>
          )}
        </div>

        {/* Document Selection */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Document <span className="text-status-error">*</span>
          </label>
          <select
            value={documentId}
            onChange={(e) => {
              setDocumentId(e.target.value)
              setErrors((prev) => ({ ...prev, documentId: '' }))
            }}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
          >
            <option value="">Select a verified document</option>
            {documents.map((document) => (
              <option key={document.id} value={document.id}>
                {document.fileName} ({document.type})
              </option>
            ))}
          </select>
          {errors.documentId && (
            <p className="text-body-xs text-status-error mt-1">
              {errors.documentId}
            </p>
          )}
        </div>

        {/* Expiry Days */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Expires In (Days)
          </label>
          <Input
            type="number"
            value={expiresInDays}
            onChange={(e) => {
              setExpiresInDays(e.target.value.replace(/\D/g, ''))
              setErrors((prev) => ({ ...prev, expiresInDays: '' }))
            }}
            placeholder="7"
            min={1}
            max={30}
            error={errors.expiresInDays}
            description="Number of days until the attestation request expires (1-30)"
          />
        </div>

        {/* Error Display */}
        {createAttestation.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Creation Failed
              </p>
              <p className="text-body-xs text-status-error">
                {createAttestation.error?.message ||
                  errors.submit ||
                  'An error occurred while creating the attestation'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={createAttestation.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={
            createAttestation.isPending ||
            !sponsorshipId ||
            !documentId
          }
          loading={createAttestation.isPending}
        >
          Request Attestation
        </Button>
      </ModalFooter>
    </Modal>
  )
}

