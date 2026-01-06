'use client'

/**
 * FirstDocumentStep Component
 *
 * Upload first document prompt with:
 * - Drag-and-drop file upload zone
 * - File preview after selection
 * - Supported file types info
 */

import { useState, useCallback, useRef, type DragEvent, type ChangeEvent } from 'react'
import { Button } from '@/interface/components/ui/Button'
import { Card, CardContent } from '@/interface/components/ui/Card'
import { cn } from '@/lib/utils'
import type { OnboardingFormData } from '../OnboardingProvider'

// ============================================================================
// Types
// ============================================================================

export interface FirstDocumentStepProps {
  /** Called when step is complete */
  onComplete: (data?: Partial<OnboardingFormData>) => void
  /** Called when user clicks back */
  onBack?: () => void
  /** Called when user skips this step */
  onSkip: () => void
  /** Loading state */
  isLoading?: boolean
  /** Current form data */
  formData: OnboardingFormData
  /** Update form data */
  updateFormData: (data: Partial<OnboardingFormData>) => void
}

interface UploadedFile {
  name: string
  size: number
  type: string
  preview?: string
}

// ============================================================================
// Constants
// ============================================================================

const ACCEPTED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

// ============================================================================
// FirstDocumentStep Component
// ============================================================================

export function FirstDocumentStep({
  onComplete,
  onBack,
  onSkip,
  isLoading,
  formData: _formData,
  updateFormData,
}: FirstDocumentStepProps) {
  // _formData is passed but not directly used - we update via updateFormData
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  // Validate file
  const validateFile = useCallback((file: File): string | null => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return 'Please upload a PDF, JPEG, PNG, or WebP file'
    }
    if (file.size > MAX_FILE_SIZE) {
      return 'File size must be less than 10MB'
    }
    return null
  }, [])

  // Handle file selection
  const handleFileSelect = useCallback(
    async (file: File) => {
      setError(null)

      const validationError = validateFile(file)
      if (validationError) {
        setError(validationError)
        return
      }

      // Create preview for images
      let preview: string | undefined
      if (file.type.startsWith('image/')) {
        preview = URL.createObjectURL(file)
      }

      setUploadedFile({
        name: file.name,
        size: file.size,
        type: file.type,
        preview,
      })
    },
    [validateFile]
  )

  // Handle drag events
  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      const files = e.dataTransfer.files
      const firstFile = files[0]
      if (files.length > 0 && firstFile) {
        handleFileSelect(firstFile)
      }
    },
    [handleFileSelect]
  )

  // Handle input change
  const handleInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      const firstFile = files?.[0]
      if (firstFile) {
        handleFileSelect(firstFile)
      }
    },
    [handleFileSelect]
  )

  // Handle upload click
  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  // Handle remove file
  const handleRemoveFile = useCallback(() => {
    setUploadedFile(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  // Handle continue
  const handleContinue = useCallback(async () => {
    if (!uploadedFile) {
      onSkip()
      return
    }

    setIsUploading(true)

    try {
      // Mock upload - in production, upload to storage
      await new Promise((resolve) => setTimeout(resolve, 1500))

      const documentData: Partial<OnboardingFormData> = {
        firstDocumentId: 'mock-doc-id-' + Date.now(),
        firstDocumentName: uploadedFile.name,
      }

      updateFormData(documentData)
      onComplete(documentData)
    } catch {
      setError('Failed to upload document. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }, [uploadedFile, updateFormData, onComplete, onSkip])

  // Format file size
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardContent>
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-brand-primary-subtle flex items-center justify-center">
            <DocumentIcon className="w-8 h-8 text-brand" />
          </div>
          <h1 className="text-heading-lg text-fg">Upload Your First Document</h1>
          <p className="text-body-md text-fg-muted mt-2 max-w-md mx-auto">
            Start building your verified document portfolio with an important document.
          </p>
        </div>

        {/* Upload zone */}
        <div
          className={cn(
            'relative border-2 border-dashed rounded-xl p-8 transition-all duration-200',
            'flex flex-col items-center justify-center text-center',
            isDragging && 'border-brand bg-brand-primary-subtle/50',
            !isDragging && !uploadedFile && 'border-border hover:border-brand/50 hover:bg-surface-secondary',
            uploadedFile && 'border-success bg-success/5',
            error && 'border-error bg-error/5'
          )}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            onChange={handleInputChange}
            className="sr-only"
            aria-label="Upload document"
          />

          {!uploadedFile ? (
            <>
              <div
                className={cn(
                  'w-12 h-12 rounded-full flex items-center justify-center mb-4',
                  isDragging ? 'bg-brand/10' : 'bg-surface-tertiary'
                )}
              >
                <UploadIcon
                  className={cn(
                    'w-6 h-6',
                    isDragging ? 'text-brand' : 'text-fg-muted'
                  )}
                />
              </div>
              <p className="text-body-md text-fg mb-1">
                <button
                  type="button"
                  onClick={handleUploadClick}
                  className="text-brand font-medium hover:underline focus:outline-none focus:ring-2 focus:ring-brand/20 rounded"
                >
                  Click to upload
                </button>
                {' '}or drag and drop
              </p>
              <p className="text-body-sm text-fg-muted">
                PDF, JPEG, PNG, or WebP (max 10MB)
              </p>
            </>
          ) : (
            <div className="flex items-center gap-4 w-full">
              {/* File preview/icon */}
              <div className="flex-shrink-0">
                {uploadedFile.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={uploadedFile.preview}
                    alt="Document preview"
                    className="w-16 h-16 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-error/10 flex items-center justify-center">
                    <PdfIcon className="w-8 h-8 text-error" />
                  </div>
                )}
              </div>

              {/* File info */}
              <div className="flex-1 text-left min-w-0">
                <p className="text-label-md text-fg truncate">{uploadedFile.name}</p>
                <p className="text-body-sm text-fg-muted">
                  {formatFileSize(uploadedFile.size)}
                </p>
              </div>

              {/* Remove button */}
              <button
                type="button"
                onClick={handleRemoveFile}
                className="flex-shrink-0 p-2 rounded-full hover:bg-surface-tertiary transition-colors"
                aria-label="Remove file"
              >
                <XIcon className="w-5 h-5 text-fg-muted" />
              </button>
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="mt-4 p-3 bg-error/10 border border-error/20 rounded-lg flex items-center gap-2">
            <AlertIcon className="w-4 h-4 text-error flex-shrink-0" />
            <p className="text-body-sm text-error">{error}</p>
          </div>
        )}

        {/* Document types info */}
        <div className="mt-6 p-4 bg-surface-secondary rounded-lg">
          <p className="text-label-sm text-fg mb-2">Suggested document types:</p>
          <ul className="text-body-sm text-fg-muted space-y-1">
            <li className="flex items-center gap-2">
              <CheckIcon className="w-4 h-4 text-success" />
              Academic transcripts or certificates
            </li>
            <li className="flex items-center gap-2">
              <CheckIcon className="w-4 h-4 text-success" />
              Bank statements or financial documents
            </li>
            <li className="flex items-center gap-2">
              <CheckIcon className="w-4 h-4 text-success" />
              Employment letters or payslips
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-6">
          {onBack && (
            <Button
              type="button"
              variant="ghost"
              onClick={onBack}
              disabled={isLoading || isUploading}
              className="sm:w-auto"
            >
              Back
            </Button>
          )}
          <div className="flex-1 flex flex-col sm:flex-row gap-3 sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={onSkip}
              disabled={isLoading || isUploading}
            >
              Skip for now
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleContinue}
              loading={isUploading || isLoading}
              loadingText="Uploading..."
              disabled={!!error}
            >
              {uploadedFile ? 'Upload & Continue' : 'Continue'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Icons
// ============================================================================

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
      />
    </svg>
  )
}

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
      />
    </svg>
  )
}

function PdfIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M7 18h2V6H7v12zm4 0h2V6h-2v12zm4 0h2V6h-2v12z" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
      />
    </svg>
  )
}

export default FirstDocumentStep
