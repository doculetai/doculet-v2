'use client'

/**
 * Delete Program Modal Component
 *
 * Confirmation modal for deleting a program following DDD/CA patterns.
 */

import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useDeleteProgram, useProgram } from '@/lib/react-query/hooks'
import { AlertTriangle } from 'lucide-react'

interface DeleteProgramModalProps {
  isOpen: boolean
  onClose: () => void
  programId: string
  onSuccess?: () => void
}

export function DeleteProgramModal({
  isOpen,
  onClose,
  programId,
  onSuccess,
}: DeleteProgramModalProps) {
  const { data: program } = useProgram(programId)
  const deleteProgram = useDeleteProgram()

  const handleConfirm = async () => {
    try {
      await deleteProgram.mutateAsync(programId)
      onClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to delete program:', error)
    }
  }

  const handleClose = () => {
    if (!deleteProgram.isPending) {
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Delete Program"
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
            Are you sure you want to delete this program?
          </h3>
          {program && (
            <p className="text-body-sm text-fg-muted mb-4">
              <span className="font-medium">{program.name}</span> ({program.code})
              will be permanently deleted.
            </p>
          )}
          <div className="p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
            <p className="text-body-xs text-fg">
              <strong>Warning:</strong> This action cannot be undone. Any active
              applications or enrollments associated with this program may be
              affected.
            </p>
          </div>
        </div>

        {/* Error Display */}
        {deleteProgram.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Deletion Failed
              </p>
              <p className="text-body-xs text-status-error">
                {deleteProgram.error?.message ||
                  'An error occurred while deleting the program'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={deleteProgram.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={deleteProgram.isPending}
          loading={deleteProgram.isPending}
        >
          Delete Program
        </Button>
      </ModalFooter>
    </Modal>
  )
}

