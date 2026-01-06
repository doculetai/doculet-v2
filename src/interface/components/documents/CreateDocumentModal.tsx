'use client'

/**
 * Create Document Modal Component
 *
 * Modal for uploading a new document following DDD/CA patterns.
 *
 * Architecture Layers:
 * - Interface: Modal UI, React Query hook
 * - Application: UploadDocumentCommand via API route
 * - Domain: Document aggregate business logic
 * - Infrastructure: Repository persistence
 */

import { useState, useRef } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import { useUploadDocument, type DocumentType } from '@/lib/react-query/hooks'
import { Upload, FileText, AlertCircle } from 'lucide-react'

interface CreateDocumentModalProps {
  isOpen: boolean
  onClose: () => void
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

export function CreateDocumentModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateDocumentModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [documentType, setDocumentType] = useState<DocumentType>('other')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const fileInputRef = useRef<HTMLInputElement>(null)

  const uploadDocument = useUploadDocument()

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!selectedFile) {
      newErrors.file = 'Please select a file to upload'
    } else {
      // Check file size (max 10MB)
      const maxSize = 10 * 1024 * 1024 // 10MB
      if (selectedFile.size > maxSize) {
        newErrors.file = 'File size must be less than 10MB'
      }

      // Check file type
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/jpg',
      ]
      if (!allowedTypes.includes(selectedFile.type)) {
        newErrors.file = 'File must be PDF, JPEG, or PNG'
      }
    }

    if (!documentType) {
      newErrors.type = 'Please select a document type'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setErrors((prev) => ({ ...prev, file: '' }))
    }
  }

  const handleSubmit = async () => {
    if (!validate()) return

    if (!selectedFile) return

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('type', documentType)
      if (description.trim()) {
        formData.append('description', description.trim())
      }

      await uploadDocument.mutateAsync(formData)
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to upload document:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to upload document',
      })
    }
  }

  const handleClose = () => {
    if (!uploadDocument.isPending) {
      setSelectedFile(null)
      setDocumentType('other')
      setDescription('')
      setErrors({})
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Upload Document"
      size="md"
    >
      <div className="space-y-6">
        {/* File Upload */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Document File <span className="text-status-error">*</span>
          </label>
          <div className="relative">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              className="hidden"
              id="document-file-input"
            />
            <label
              htmlFor="document-file-input"
              className="flex items-center justify-center gap-3 p-6 border-2 border-dashed border-border-light rounded-lg cursor-pointer hover:border-brand transition-colors"
            >
              {selectedFile ? (
                <>
                  <FileText className="w-6 h-6 text-brand" />
                  <div className="text-center">
                    <p className="text-body-sm text-fg font-medium">
                      {selectedFile.name}
                    </p>
                    <p className="text-body-xs text-fg-muted mt-1">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Upload className="w-6 h-6 text-fg-muted" />
                  <div className="text-center">
                    <p className="text-body-sm text-fg">
                      Click to upload or drag and drop
                    </p>
                    <p className="text-body-xs text-fg-muted mt-1">
                      PDF, JPEG, or PNG (max 10MB)
                    </p>
                  </div>
                </>
              )}
            </label>
          </div>
          {errors.file && (
            <p className="text-body-xs text-status-error mt-1">{errors.file}</p>
          )}
        </div>

        {/* Document Type */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Document Type <span className="text-status-error">*</span>
          </label>
          <select
            value={documentType}
            onChange={(e) => {
              setDocumentType(e.target.value as DocumentType)
              setErrors((prev) => ({ ...prev, type: '' }))
            }}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
          >
            {documentTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {errors.type && (
            <p className="text-body-xs text-status-error mt-1">{errors.type}</p>
          )}
        </div>

        {/* Description (Optional) */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Description (Optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add any additional notes about this document..."
            rows={3}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
        </div>

        {/* Error Display */}
        {uploadDocument.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Upload Failed
              </p>
              <p className="text-body-xs text-status-error">
                {uploadDocument.error?.message ||
                  errors.submit ||
                  'An error occurred while uploading the document'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={uploadDocument.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={uploadDocument.isPending || !selectedFile || !documentType}
          loading={uploadDocument.isPending}
        >
          Upload Document
        </Button>
      </ModalFooter>
    </Modal>
  )
}

