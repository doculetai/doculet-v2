'use client'

/**
 * Bulk Approve Modal Component
 *
 * Confirmation modal for bulk approving items following DDD/CA patterns.
 */

import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { CheckCircle } from 'lucide-react'

interface BulkApproveModalProps {
  isOpen: boolean
  onClose: () => void
  itemType: string
  itemCount: number
  onConfirm: () => Promise<void>
  isLoading?: boolean
}

export function BulkApproveModal({
  isOpen,
  onClose,
  itemType,
  itemCount,
  onConfirm,
  isLoading = false,
}: BulkApproveModalProps) {
  const handleConfirm = async () => {
    try {
      await onConfirm()
      onClose()
    } catch (error) {
      console.error('Failed to approve items:', error)
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={`Approve ${itemCount} ${itemType}${itemCount > 1 ? 's' : ''}`}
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
            Approve {itemCount} {itemType}{itemCount > 1 ? 's' : ''}?
          </h3>
          <p className="text-body-sm text-fg-muted mb-4">
            You are about to approve {itemCount} selected {itemType}
            {itemCount > 1 ? 's' : ''}. This action will update their status to
            approved.
          </p>
        </div>
      </div>

      <ModalFooter>
        <Button variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleConfirm}
          disabled={isLoading}
          loading={isLoading}
        >
          Approve {itemCount} {itemType}{itemCount > 1 ? 's' : ''}
        </Button>
      </ModalFooter>
    </Modal>
  )
}

