'use client'

/**
 * Delete Document Modal Component
 *
 * Confirmation modal for deleting a document following DDD/CA patterns.
 *
 * Architecture Layers:
 * - Interface: Modal UI, React Query hook
 * - Application: DeleteDocumentCommand via API route
 * - Domain: Document aggregate business logic
 * - Infrastructure: Repository persistence
 */

import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useDeleteDocument, useDocument } from '@/lib/react-query/hooks'
import { AlertTriangle, FileText } from 'lucide-react'

interface DeleteDocumentModalProps {
  isOpen: boolean
  onClose: () => void
  documentId: string
  onSuccess?: () => void
}

export function DeleteDocumentModal({
  isOpen,
  onClose,
  documentId,
  onSuccess,
}: DeleteDocumentModalProps) {
  const { data: document } = useDocument(documentId)
  const deleteDocument = useDeleteDocument()

  const handleConfirm = async () => {
    try {
      await deleteDocument.mutateAsync(documentId)
      onClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to delete document:', error)
    }
  }

  const handleClose = () => {
    if (!deleteDocument.isPending) {
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Delete Document"
      size="sm"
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
            Are you sure you want to delete this document?
          </h3>
          {document && (
            <p className="text-body-sm text-fg-muted mb-4">
              <span className="font-medium">{document.fileName}</span> will be
              permanently deleted. This action cannot be undone.
            </p>
          )}
          <div className="p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
            <p className="text-body-xs text-fg">
              <strong>Warning:</strong> Deleting this document may affect any
              verifications or applications that depend on it.
            </p>
          </div>
        </div>

        {/* Error Display */}
        {deleteDocument.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <FileText className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Delete Failed
              </p>
              <p className="text-body-xs text-status-error">
                {deleteDocument.error?.message ||
                  'An error occurred while deleting the document'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={deleteDocument.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirm}
          disabled={deleteDocument.isPending}
          loading={deleteDocument.isPending}
        >
          Delete Document
        </Button>
      </ModalFooter>
    </Modal>
  )
}

