'use client'

/**
 * Edit Document Modal Component
 *
 * Modal for editing document metadata following DDD/CA patterns.
 *
 * Architecture Layers:
 * - Interface: Modal UI, React Query hooks
 * - Application: UpdateDocumentCommand via API route
 * - Domain: Document aggregate business logic
 * - Infrastructure: Repository persistence
 */

import { useState, useEffect } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import {
  useDocument,
  useUpdateDocument,
  type DocumentType,
} from '@/lib/react-query/hooks'
import { AlertCircle, FileText } from 'lucide-react'

interface EditDocumentModalProps {
  isOpen: boolean
  onClose: () => void
  documentId: string
  onSuccess?: () => void
}

const documentTypes: { value: DocumentType; label: string }[] = [
  { value: 'transcript', label: 'Transcript' },
  { value: 'bank_statement', label: 'Bank Statement' },
  { value: 'employment_letter', label: 'Employment Letter' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'payslip', label: 'Payslip' },
  { value: 'id_document', label: 'ID Document' },
  { value: 'other', label: 'Other' },
]

export function EditDocumentModal({
  isOpen,
  onClose,
  documentId,
  onSuccess,
}: EditDocumentModalProps) {
  const [documentType, setDocumentType] = useState<DocumentType>('other')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data: document, isLoading: isLoadingDocument } = useDocument(documentId)
  const updateDocument = useUpdateDocument()

  // Initialize form when document loads
  useEffect(() => {
    if (document) {
      setDocumentType(document.type)
      // Description is stored separately, not in metadata
      setDescription('')
      setErrors({})
    }
  }, [document])

  const validate = () => {
    // No validation needed - only description is editable
    setErrors({})
    return true
  }

  const handleSubmit = async () => {
    if (!validate()) return

    try {
      await updateDocument.mutateAsync({
        id: documentId,
        description: description.trim() || undefined,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to update document:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to update document',
      })
    }
  }

  const handleClose = () => {
    if (!updateDocument.isPending) {
      setErrors({})
      onClose()
    }
  }

  if (isLoadingDocument) {
    return (
      <Modal open={isOpen} onClose={handleClose} title="Edit Document" size="md">
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
        </div>
      </Modal>
    )
  }

  if (!document) {
    return (
      <Modal open={isOpen} onClose={handleClose} title="Edit Document" size="md">
        <div className="flex flex-col items-center justify-center py-8">
          <FileText className="w-12 h-12 text-fg-muted mb-4" />
          <p className="text-body-md text-fg-muted">Document not found</p>
        </div>
        <ModalFooter>
          <Button variant="outline" onClick={handleClose}>
            Close
          </Button>
        </ModalFooter>
      </Modal>
    )
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Edit Document"
      size="md"
    >
      <div className="space-y-6">
        {/* Document Info */}
        <div className="p-4 bg-surface-tertiary rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-body-sm text-fg-muted">File Name</span>
            <span className="text-body-sm font-medium text-fg">
              {document.fileName}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-sm text-fg-muted">Status</span>
            <span className="text-body-sm font-medium text-fg">
              {document.status}
            </span>
          </div>
        </div>

        {/* Document Type (Read-only) */}
        <div>
          <label className="block text-label-sm text-fg-muted mb-2">
            Document Type
          </label>
          <div className="px-4 py-2.5 bg-surface-tertiary border border-border-light rounded-lg text-fg">
            {documentTypes.find((t) => t.value === documentType)?.label || documentType}
          </div>
          <p className="text-body-xs text-fg-muted mt-1">
            Document type cannot be changed after upload
          </p>
        </div>

        {/* Description - Note: API only supports description in metadata, which may not be editable */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add any additional notes about this document..."
            rows={3}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
          <p className="text-body-xs text-fg-muted mt-1">
            Note: Description updates may be limited by document status
          </p>
        </div>

        {/* Error Display */}
        {updateDocument.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Update Failed
              </p>
              <p className="text-body-xs text-status-error">
                {updateDocument.error?.message ||
                  errors.submit ||
                  'An error occurred while updating the document'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={updateDocument.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={updateDocument.isPending || !documentType}
          loading={updateDocument.isPending}
        >
          Save Changes
        </Button>
      </ModalFooter>
    </Modal>
  )
}

