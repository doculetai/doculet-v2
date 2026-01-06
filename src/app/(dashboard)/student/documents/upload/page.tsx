'use client'

/**
 * Document Upload Wizard
 *
 * Multi-step upload flow:
 * 1. Select Type - Choose document category
 * 2. Upload - Drag & drop or browse files
 * 3. Review - Preview and add metadata
 * 4. Confirm - Submit for verification
 */

import { useState, useCallback, type DragEvent, type ChangeEvent } from 'react'
import Link from 'next/link'
import { Button, Input } from '@/interface/components/ui'
import { SmartDocumentInput } from '@/interface/components/forms/SmartDocumentInput'
import type { DocumentType } from '@/interface/components/student'

// ============================================================================
// Types
// ============================================================================

type WizardStep = 'type' | 'upload' | 'review' | 'confirm'

interface UploadedFile {
  file: File
  preview: string
  name: string
  size: number
  type: string
}

// ============================================================================
// Document Type Options
// ============================================================================

interface DocumentTypeOption {
  type: DocumentType
  label: string
  description: string
  icon: React.ReactNode
  acceptedFormats: string[]
}

const documentTypes: DocumentTypeOption[] = [
  {
    type: 'bank_statement',
    label: 'Bank Statement',
    description: 'Monthly or quarterly bank statements from Nigerian banks',
    icon: <BankIcon className="w-8 h-8" />,
    acceptedFormats: ['PDF', 'PNG', 'JPG'],
  },
  {
    type: 'id_document',
    label: 'ID Document',
    description: 'National ID, passport, driver\'s license, or voter\'s card',
    icon: <IdCardIcon className="w-8 h-8" />,
    acceptedFormats: ['PDF', 'PNG', 'JPG'],
  },
  {
    type: 'transcript',
    label: 'Transcript',
    description: 'Academic transcripts from schools or examination bodies',
    icon: <TranscriptIcon className="w-8 h-8" />,
    acceptedFormats: ['PDF'],
  },
  {
    type: 'academic',
    label: 'Academic Document',
    description: 'Admission letters, certificates, or other academic records',
    icon: <AcademicIcon className="w-8 h-8" />,
    acceptedFormats: ['PDF', 'PNG', 'JPG'],
  },
  {
    type: 'other',
    label: 'Other Document',
    description: 'Any other document that requires verification',
    icon: <DocumentIcon className="w-8 h-8" />,
    acceptedFormats: ['PDF', 'PNG', 'JPG'],
  },
]

// ============================================================================
// Upload Wizard Component
// ============================================================================

export default function UploadWizardPage() {
  const [currentStep, setCurrentStep] = useState<WizardStep>('type')
  const [selectedType, setSelectedType] = useState<DocumentType | null>(null)
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [documentTitle, setDocumentTitle] = useState('')
  const [documentIssuer, setDocumentIssuer] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [extractedMetadata, setExtractedMetadata] = useState<{
    amount?: number
    date?: string
    issuer?: string
    type?: string
    confidence: number
  } | null>(null)

  const steps: { key: WizardStep; label: string }[] = [
    { key: 'type', label: 'Document Type' },
    { key: 'upload', label: 'Upload File' },
    { key: 'review', label: 'Review Details' },
    { key: 'confirm', label: 'Confirm' },
  ]

  const currentStepIndex = steps.findIndex((s) => s.key === currentStep)

  // File handling
  const handleFileSelect = useCallback((file: File) => {
    const preview = URL.createObjectURL(file)
    setUploadedFile({
      file,
      preview,
      name: file.name,
      size: file.size,
      type: file.type,
    })

    // Auto-fill title from filename
    const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '')
    setDocumentTitle(nameWithoutExt.replace(/[-_]/g, ' '))
  }, [])

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }, [handleFileSelect])

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }, [handleFileSelect])

  // Navigation
  const goNext = () => {
    const nextIndex = currentStepIndex + 1
    if (nextIndex < steps.length) {
      const step = steps[nextIndex]
      if (step) setCurrentStep(step.key)
    }
  }

  const goPrev = () => {
    const prevIndex = currentStepIndex - 1
    if (prevIndex >= 0) {
      const step = steps[prevIndex]
      if (step) setCurrentStep(step.key)
    }
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setIsSubmitting(false)
    setCurrentStep('confirm')
  }

  const canProceed = () => {
    switch (currentStep) {
      case 'type':
        return selectedType !== null
      case 'upload':
        return uploadedFile !== null
      case 'review':
        return documentTitle.trim().length > 0
      default:
        return true
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/student/documents"
          className="p-2 rounded-lg hover:bg-surface-hover transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5 text-fg-muted" />
        </Link>
        <div>
          <h1 className="text-heading-xl text-fg">Upload Document</h1>
          <p className="text-body-md text-fg-muted mt-1">
            Add a new document for verification
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <nav aria-label="Progress" className="relative">
        <ol className="flex items-center justify-between">
          {steps.map((step, index) => {
            const isCompleted = index < currentStepIndex
            const isCurrent = step.key === currentStep

            return (
              <li key={step.key} className="relative flex-1">
                <div className="flex items-center">
                  {/* Step circle */}
                  <div
                    className={`
                      relative z-10 flex items-center justify-center
                      w-10 h-10 rounded-full
                      text-label-md font-medium
                      transition-all duration-300
                      ${isCompleted
                        ? 'bg-brand text-white'
                        : isCurrent
                          ? 'bg-brand text-white ring-4 ring-brand/20'
                          : 'bg-surface-tertiary text-fg-muted border-2 border-border-light'
                      }
                    `}
                  >
                    {isCompleted ? (
                      <CheckIcon className="w-5 h-5" />
                    ) : (
                      index + 1
                    )}
                  </div>

                  {/* Connector line */}
                  {index < steps.length - 1 && (
                    <div
                      className={`
                        flex-1 h-0.5 mx-2
                        transition-colors duration-300
                        ${isCompleted ? 'bg-brand' : 'bg-border-light'}
                      `}
                    />
                  )}
                </div>

                {/* Step label */}
                <span
                  className={`
                    absolute top-12 left-0 w-max max-w-[100px]
                    text-label-xs text-center
                    ${isCurrent ? 'text-brand font-medium' : 'text-fg-muted'}
                  `}
                >
                  {step.label}
                </span>
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Step Content */}
      <div className="bg-surface rounded-xl border border-border-light shadow-card p-6 mt-16">
        {/* Step 1: Select Type */}
        {currentStep === 'type' && (
          <div className="space-y-6 animate-fade-up">
            <div>
              <h2 className="text-heading-md text-fg mb-2">
                What type of document are you uploading?
              </h2>
              <p className="text-body-md text-fg-muted">
                Select the category that best describes your document
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {documentTypes.map((docType) => (
                <button
                  key={docType.type}
                  type="button"
                  onClick={() => setSelectedType(docType.type)}
                  className={`
                    p-4 rounded-xl border-2 text-left
                    transition-all duration-200
                    ${selectedType === docType.type
                      ? 'border-brand bg-brand-primary-subtle'
                      : 'border-border-light hover:border-brand/50 hover:bg-surface-hover'
                    }
                  `}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`
                        p-3 rounded-xl
                        ${selectedType === docType.type
                          ? 'bg-brand text-white'
                          : 'bg-surface-tertiary text-fg-muted'
                        }
                      `}
                    >
                      {docType.icon}
                    </span>
                    <div className="flex-1">
                      <h3 className="text-label-md text-fg font-medium mb-1">
                        {docType.label}
                      </h3>
                      <p className="text-body-sm text-fg-muted mb-2">
                        {docType.description}
                      </p>
                      <p className="text-label-xs text-fg-placeholder">
                        Accepts: {docType.acceptedFormats.join(', ')}
                      </p>
                    </div>
                    {selectedType === docType.type && (
                      <CheckCircleIcon className="w-6 h-6 text-brand flex-shrink-0" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Upload */}
        {currentStep === 'upload' && (
          <div className="space-y-6 animate-fade-up">
            <div>
              <h2 className="text-heading-md text-fg mb-2">
                Upload your {documentTypes.find((t) => t.type === selectedType)?.label}
              </h2>
              <p className="text-body-md text-fg-muted">
                Drag and drop your file or click to browse. Metadata will be auto-extracted.
              </p>
            </div>

            {/* Smart Document Input with auto-extraction */}
            {!uploadedFile ? (
              <SmartDocumentInput
                onFileSelect={(file) => {
                  handleFileSelect(file)
                }}
                onMetadataExtracted={(metadata) => {
                  setExtractedMetadata(metadata)
                  // Auto-fill form fields if metadata is available
                  if (metadata.issuer && !documentIssuer) {
                    setDocumentIssuer(metadata.issuer)
                  }
                  if (metadata.date && !documentTitle.includes(metadata.date)) {
                    // Could add date to title if relevant
                  }
                }}
              />
            ) : (
              <div className="space-y-4">
                {/* File Preview */}
                <div className="flex items-center gap-4 p-4 bg-surface-tertiary rounded-xl">
                  <div className="w-16 h-16 rounded-lg bg-surface flex items-center justify-center">
                    {uploadedFile.type.startsWith('image/') ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={uploadedFile.preview}
                        alt="Preview"
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <FileIcon className="w-8 h-8 text-fg-muted" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-label-md text-fg font-medium">
                      {uploadedFile.name}
                    </p>
                    <p className="text-body-sm text-fg-muted">
                      {formatFileSize(uploadedFile.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedFile(null)
                      setExtractedMetadata(null)
                    }}
                    className="p-2 rounded-lg hover:bg-surface-hover transition-colors"
                  >
                    <XIcon className="w-5 h-5 text-fg-muted" />
                  </button>
                </div>

                {/* Show extracted metadata if available */}
                {extractedMetadata && extractedMetadata.confidence > 0 && (
                  <div className="p-4 bg-brand-primary-subtle rounded-xl border border-brand/20">
                    <p className="text-body-sm font-medium text-fg mb-2">
                      Metadata extracted ({Math.round(extractedMetadata.confidence * 100)}% confidence)
                    </p>
                    {extractedMetadata.issuer && (
                      <p className="text-body-xs text-fg-muted">
                        Issuer: {extractedMetadata.issuer}
                      </p>
                    )}
                    {extractedMetadata.date && (
                      <p className="text-body-xs text-fg-muted">
                        Date: {extractedMetadata.date}
                      </p>
                    )}
                    {extractedMetadata.amount && (
                      <p className="text-body-xs text-fg-muted">
                        Amount: {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(extractedMetadata.amount / 100)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Review */}
        {currentStep === 'review' && (
          <div className="space-y-6 animate-fade-up">
            <div>
              <h2 className="text-heading-md text-fg mb-2">
                Review document details
              </h2>
              <p className="text-body-md text-fg-muted">
                Add or edit information about your document
              </p>
            </div>

            {/* Preview */}
            {uploadedFile && (
              <div className="flex items-center gap-4 p-4 bg-surface-tertiary rounded-xl">
                <div className="w-16 h-16 rounded-lg bg-surface flex items-center justify-center">
                  {uploadedFile.type.startsWith('image/') ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={uploadedFile.preview}
                      alt="Preview"
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <FileIcon className="w-8 h-8 text-fg-muted" />
                  )}
                </div>
                <div>
                  <p className="text-label-md text-fg font-medium">
                    {uploadedFile.name}
                  </p>
                  <p className="text-body-sm text-fg-muted">
                    {formatFileSize(uploadedFile.size)} · {documentTypes.find((t) => t.type === selectedType)?.label}
                  </p>
                </div>
              </div>
            )}

            {/* Form fields */}
            <div className="space-y-4">
              <div>
                <label htmlFor="title" className="block text-label-sm text-fg mb-2">
                  Document Title <span className="text-error">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  value={documentTitle}
                  onChange={(e) => setDocumentTitle(e.target.value)}
                  placeholder="e.g., GTBank Statement December 2024"
                  className="
                    w-full px-4 py-3
                    bg-surface text-fg text-body-md
                    border border-border-light rounded-xl
                    placeholder:text-fg-placeholder
                    focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                    transition-colors
                  "
                />
              </div>

              <div>
                <label htmlFor="issuer" className="block text-label-sm text-fg mb-2">
                  Issuing Organization
                </label>
                <input
                  id="issuer"
                  type="text"
                  value={documentIssuer}
                  onChange={(e) => setDocumentIssuer(e.target.value)}
                  placeholder="e.g., Guaranty Trust Bank"
                  className="
                    w-full px-4 py-3
                    bg-surface text-fg text-body-md
                    border border-border-light rounded-xl
                    placeholder:text-fg-placeholder
                    focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand
                    transition-colors
                  "
                />
              </div>
            </div>

            {/* Verification note */}
            <div className="p-4 bg-warning-bg rounded-xl flex gap-3">
              <InfoIcon className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
              <div className="text-body-sm text-fg">
                <p className="font-medium mb-1">Verification will begin automatically</p>
                <p className="text-fg-muted">
                  Once submitted, your document will be queued for AI-powered verification.
                  You'll receive a notification when verification is complete.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Confirm */}
        {currentStep === 'confirm' && (
          <div className="text-center py-8 animate-fade-up">
            <div className="w-20 h-20 rounded-full bg-success-bg mx-auto mb-6 flex items-center justify-center">
              <CheckCircleIcon className="w-10 h-10 text-success" />
            </div>
            <h2 className="text-heading-lg text-fg mb-2">
              Document Uploaded Successfully!
            </h2>
            <p className="text-body-md text-fg-muted max-w-md mx-auto mb-8">
              Your document has been submitted for verification. You can track its progress
              in your documents list.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link href="/student/documents">
                <Button variant="secondary" size="lg">
                  View All Documents
                </Button>
              </Link>
              <Button
                variant="primary"
                size="lg"
                onClick={() => {
                  setCurrentStep('type')
                  setSelectedType(null)
                  setUploadedFile(null)
                  setDocumentTitle('')
                  setDocumentIssuer('')
                }}
              >
                Upload Another
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      {currentStep !== 'confirm' && (
        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            onClick={goPrev}
            disabled={currentStepIndex === 0}
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Back
          </Button>

          {currentStep === 'review' ? (
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={!canProceed() || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <LoaderIcon className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit for Verification
                  <ArrowRightIcon className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={goNext}
              disabled={!canProceed()}
            >
              Continue
              <ArrowRightIcon className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// ============================================================================
// Icons
// ============================================================================

function ArrowLeftIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
    </svg>
  )
}

function BankIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
    </svg>
  )
}

function IdCardIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
    </svg>
  )
}

function TranscriptIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}

function AcademicIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function UploadCloudIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
    </svg>
  )
}

function FileIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  )
}

function LoaderIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}
