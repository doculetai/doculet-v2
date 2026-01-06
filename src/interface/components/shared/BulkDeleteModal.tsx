'use client'

/**
 * Bulk Delete Modal Component
 *
 * Confirmation modal for bulk deleting items following DDD/CA patterns.
 */

import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { AlertTriangle } from 'lucide-react'

interface BulkDeleteModalProps {
  isOpen: boolean
  onClose: () => void
  itemType: string
  itemCount: number
  onConfirm: () => Promise<void>
  isLoading?: boolean
}

export function BulkDeleteModal({
  isOpen,
  onClose,
  itemType,
  itemCount,
  onConfirm,
  isLoading = false,
}: BulkDeleteModalProps) {
  const handleConfirm = async () => {
    try {
      await onConfirm()
      onClose()
    } catch (error) {
      console.error('Failed to delete items:', error)
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={`Delete ${itemCount} ${itemType}${itemCount > 1 ? 's' : ''}`}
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
            Delete {itemCount} {itemType}{itemCount > 1 ? 's' : ''}?
          </h3>
          <p className="text-body-sm text-fg-muted mb-4">
            You are about to permanently delete {itemCount} selected {itemType}
            {itemCount > 1 ? 's' : ''}. This action cannot be undone.
          </p>
          <div className="p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
            <p className="text-body-xs text-fg">
              <strong>Warning:</strong> This will permanently delete all
              selected items and cannot be reversed.
            </p>
          </div>
        </div>
      </div>

      <ModalFooter>
        <Button variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={isLoading}
          loading={isLoading}
        >
          Delete {itemCount} {itemType}{itemCount > 1 ? 's' : ''}
        </Button>
      </ModalFooter>
    </Modal>
  )
}

