'use client'

/**
 * Bulk Reject Modal Component
 *
 * Confirmation modal for bulk rejecting items following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { AlertTriangle } from 'lucide-react'

interface BulkRejectModalProps {
  isOpen: boolean
  onClose: () => void
  itemType: string
  itemCount: number
  onConfirm: (reason: string) => Promise<void>
  isLoading?: boolean
}

export function BulkRejectModal({
  isOpen,
  onClose,
  itemType,
  itemCount,
  onConfirm,
  isLoading = false,
}: BulkRejectModalProps) {
  const [reason, setReason] = useState('')

  const handleConfirm = async () => {
    if (!reason.trim()) {
      return
    }

    try {
      await onConfirm(reason.trim())
      handleClose()
    } catch (error) {
      console.error('Failed to reject items:', error)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      setReason('')
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title={`Reject ${itemCount} ${itemType}${itemCount > 1 ? 's' : ''}`}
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
            Reject {itemCount} {itemType}{itemCount > 1 ? 's' : ''}?
          </h3>
          <p className="text-body-sm text-fg-muted mb-4">
            You are about to reject {itemCount} selected {itemType}
            {itemCount > 1 ? 's' : ''}. This action cannot be undone.
          </p>
        </div>

        {/* Reason */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Reason for Rejection <span className="text-status-error">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please provide a reason for rejecting these items..."
            rows={4}
            required
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
        </div>
      </div>

      <ModalFooter>
        <Button variant="outline" onClick={handleClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={isLoading || !reason.trim()}
          loading={isLoading}
        >
          Reject {itemCount} {itemType}{itemCount > 1 ? 's' : ''}
        </Button>
      </ModalFooter>
    </Modal>
  )
}

