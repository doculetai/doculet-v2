'use client'

/**
 * University Bulk Student Import Page
 *
 * Bulk student import functionality for universities with:
 * - CSV upload interface
 * - Template download
 * - Preview imported data
 * - Validation feedback (errors, warnings)
 * - Confirm import
 * - Import history
 */

import { useState, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import { Button, Badge, Card, Modal, ModalFooter } from '@/interface/components/ui'
import {
  useImportHistory,
  useValidateImport,
  useConfirmImport,
  type ImportRecord,
  type ValidationResult,
  type ParsedStudent,
} from '@/lib/react-query/hooks/import'

// ============================================================================
// Types
// ============================================================================

type ImportStep = 'upload' | 'preview' | 'importing' | 'complete'

interface FileValidation {
  isValid: boolean
  errors: string[]
}

// ============================================================================
// Constants
// ============================================================================

const ACCEPTED_FILE_TYPES = '.csv'
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

const CSV_TEMPLATE_HEADERS = [
  'first_name',
  'last_name',
  'email',
  'student_id',
  'program',
  'faculty',
  'admission_year',
  'phone',
]

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function validateFile(file: File): FileValidation {
  const errors: string[] = []

  if (!file.name.endsWith('.csv')) {
    errors.push('File must be a CSV file')
  }

  if (file.size > MAX_FILE_SIZE) {
    errors.push(`File size exceeds ${formatFileSize(MAX_FILE_SIZE)} limit`)
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

function downloadTemplate() {
  const headers = CSV_TEMPLATE_HEADERS.join(',')
  const sampleRow = [
    'John',
    'Doe',
    'john.doe@email.com',
    'STU001',
    'Computer Science',
    'Engineering',
    '2024',
    '+2348012345678',
  ].join(',')

  const csvContent = `${headers}\n${sampleRow}`
  const blob = new Blob([csvContent], { type: 'text/csv' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'student_import_template.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)
}

// ============================================================================
// Loading Skeletons
// ============================================================================

function HistoryTableSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden flex items-center gap-4 p-4 bg-surface rounded-lg border border-border-light"
        >
          <div className="w-10 h-10 bg-surface-raised rounded-lg animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 bg-surface-raised rounded animate-pulse" />
            <div className="h-3 w-48 bg-surface-raised rounded animate-pulse" />
          </div>
          <div className="h-6 w-20 bg-surface-raised rounded-full animate-pulse" />
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// File Upload Component
// ============================================================================

function FileUpload({
  onFileSelect,
  file,
  onRemove,
}: {
  onFileSelect: (file: File) => void
  file: File | null
  onRemove: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const droppedFile = e.dataTransfer.files[0]
      if (droppedFile) {
        onFileSelect(droppedFile)
      }
    },
    [onFileSelect]
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0]
      if (selectedFile) {
        onFileSelect(selectedFile)
      }
    },
    [onFileSelect]
  )

  if (file) {
    return (
      <div className="flex items-center gap-4 p-4 bg-surface-tertiary rounded-xl border border-border-light">
        <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
          <FileIcon className="w-6 h-6 text-success" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-label-md text-fg font-medium truncate">{file.name}</p>
          <p className="text-body-sm text-fg-muted">{formatFileSize(file.size)}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onRemove}>
          <CloseIcon className="w-4 h-4" />
        </Button>
      </div>
    )
  }

  return (
    <div
      className={`
        relative p-8 rounded-xl border-2 border-dashed transition-colors cursor-pointer
        ${isDragging ? 'border-brand bg-brand/5' : 'border-border-light hover:border-brand/50'}
      `}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        onChange={handleFileChange}
        className="hidden"
      />
      <div className="text-center">
        <div className="w-16 h-16 rounded-full bg-brand-primary-subtle flex items-center justify-center mx-auto mb-4">
          <UploadIcon className="w-8 h-8 text-brand" />
        </div>
        <h3 className="text-label-lg text-fg font-medium mb-1">
          Drop your CSV file here
        </h3>
        <p className="text-body-sm text-fg-muted mb-4">
          or click to browse your files
        </p>
        <p className="text-body-xs text-fg-placeholder">
          Supported format: CSV (max {formatFileSize(MAX_FILE_SIZE)})
        </p>
      </div>
    </div>
  )
}

// ============================================================================
// Preview Table Component
// ============================================================================

function PreviewTable({
  data,
  errors,
  warnings,
}: {
  data: ParsedStudent[]
  errors: ValidationResult['errors']
  warnings: ValidationResult['warnings']
}) {
  const [page, setPage] = useState(1)
  const pageSize = 10
  const totalPages = Math.ceil(data.length / pageSize)

  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize
    return data.slice(start, start + pageSize)
  }, [data, page])

  const getRowStatus = (rowIndex: number) => {
    const hasError = errors.some((e) => e.row === rowIndex + 1)
    const hasWarning = warnings.some((w) => w.row === rowIndex + 1)
    if (hasError) return 'error'
    if (hasWarning) return 'warning'
    return 'valid'
  }

  const getRowErrors = (rowIndex: number) => {
    return errors.filter((e) => e.row === rowIndex + 1)
  }

  const getRowWarnings = (rowIndex: number) => {
    return warnings.filter((w) => w.row === rowIndex + 1)
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-border-light">
        <table className="w-full">
          <thead className="bg-surface-tertiary">
            <tr>
              <th className="px-4 py-3 text-left text-label-sm text-fg-muted font-medium">Status</th>
              <th className="px-4 py-3 text-left text-label-sm text-fg-muted font-medium">Name</th>
              <th className="px-4 py-3 text-left text-label-sm text-fg-muted font-medium">Email</th>
              <th className="px-4 py-3 text-left text-label-sm text-fg-muted font-medium">Student ID</th>
              <th className="px-4 py-3 text-left text-label-sm text-fg-muted font-medium">Program</th>
              <th className="px-4 py-3 text-left text-label-sm text-fg-muted font-medium">Issues</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {paginatedData.map((student, index) => {
              const actualIndex = (page - 1) * pageSize + index
              const status = getRowStatus(actualIndex)
              const rowErrors = getRowErrors(actualIndex)
              const rowWarnings = getRowWarnings(actualIndex)

              return (
                <tr
                  key={index}
                  className={`
                    ${status === 'error' ? 'bg-error/5' : ''}
                    ${status === 'warning' ? 'bg-warning/5' : ''}
                    ${status === 'valid' ? 'bg-surface' : ''}
                    hover:bg-surface-hover transition-colors
                  `}
                >
                  <td className="px-4 py-3">
                    {status === 'error' && (
                      <Badge variant="danger" size="sm">Error</Badge>
                    )}
                    {status === 'warning' && (
                      <Badge variant="warning" size="sm">Warning</Badge>
                    )}
                    {status === 'valid' && (
                      <Badge variant="success" size="sm">Valid</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-body-sm text-fg">
                    {student.firstName} {student.lastName}
                  </td>
                  <td className="px-4 py-3 text-body-sm text-fg-muted">{student.email}</td>
                  <td className="px-4 py-3 text-body-sm text-fg-muted">{student.studentId}</td>
                  <td className="px-4 py-3 text-body-sm text-fg-muted">{student.program}</td>
                  <td className="px-4 py-3">
                    {rowErrors.length > 0 && (
                      <div className="text-body-xs text-error">
                        {rowErrors.map((e, i) => (
                          <div key={i}>{e.message}</div>
                        ))}
                      </div>
                    )}
                    {rowWarnings.length > 0 && (
                      <div className="text-body-xs text-warning">
                        {rowWarnings.map((w, i) => (
                          <div key={i}>{w.message}</div>
                        ))}
                      </div>
                    )}
                    {rowErrors.length === 0 && rowWarnings.length === 0 && (
                      <span className="text-body-xs text-fg-placeholder">-</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-body-sm text-fg-muted">
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, data.length)} of{' '}
            {data.length} records
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <span className="text-body-sm text-fg-muted px-2">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Import History Item
// ============================================================================

function ImportHistoryItem({ record }: { record: ImportRecord }) {
  const statusConfig = {
    completed: { variant: 'success' as const, label: 'Completed' },
    failed: { variant: 'danger' as const, label: 'Failed' },
    partial: { variant: 'warning' as const, label: 'Partial' },
    processing: { variant: 'info' as const, label: 'Processing' },
  }

  const config = statusConfig[record.status] || statusConfig.completed

  return (
    <div className="flex items-center gap-4 p-4 bg-surface rounded-lg border border-border-light hover:shadow-card transition-shadow">
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center ${
          record.status === 'completed'
            ? 'bg-success/10'
            : record.status === 'failed'
            ? 'bg-error/10'
            : record.status === 'partial'
            ? 'bg-warning/10'
            : 'bg-info/10'
        }`}
      >
        <FileIcon
          className={`w-5 h-5 ${
            record.status === 'completed'
              ? 'text-success'
              : record.status === 'failed'
              ? 'text-error'
              : record.status === 'partial'
              ? 'text-warning'
              : 'text-info'
          }`}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-label-md text-fg font-medium truncate">{record.fileName}</p>
        <p className="text-body-sm text-fg-muted">
          {record.successCount} imported
          {record.errorCount > 0 && (
            <span className="text-error"> / {record.errorCount} failed</span>
          )}
          {' - '}
          {formatDate(record.createdAt)}
        </p>
      </div>
      <Badge variant={config.variant} size="sm">
        {config.label}
      </Badge>
    </div>
  )
}

// ============================================================================
// University Import Page
// ============================================================================

export default function UniversityImportPage() {
  const [step, setStep] = useState<ImportStep>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [showConfirmModal, setShowConfirmModal] = useState(false)

  // API hooks
  const { data: historyData, isLoading: historyLoading } = useImportHistory()
  const { mutate: validateImport, isPending: validating } = useValidateImport()
  const { mutate: confirmImport, isPending: importing } = useConfirmImport()

  const handleFileSelect = useCallback((selectedFile: File) => {
    const validation = validateFile(selectedFile)
    if (!validation.isValid) {
      setFileError(validation.errors[0] ?? null)
      return
    }
    setFile(selectedFile)
    setFileError(null)
  }, [])

  const handleRemoveFile = useCallback(() => {
    setFile(null)
    setFileError(null)
    setValidationResult(null)
    setStep('upload')
  }, [])

  const handleValidate = useCallback(() => {
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    validateImport(formData, {
      onSuccess: (result) => {
        setValidationResult(result)
        setStep('preview')
      },
      onError: (error) => {
        setFileError(error.message)
      },
    })
  }, [file, validateImport])

  const handleConfirmImport = useCallback(() => {
    if (!validationResult?.importId) return

    confirmImport(
      { importId: validationResult.importId },
      {
        onSuccess: () => {
          setStep('complete')
          setShowConfirmModal(false)
        },
        onError: (error) => {
          setFileError(error.message)
          setShowConfirmModal(false)
        },
      }
    )
  }, [validationResult, confirmImport])

  const handleStartNew = useCallback(() => {
    setFile(null)
    setFileError(null)
    setValidationResult(null)
    setStep('upload')
  }, [])

  const importHistory = historyData?.items ?? []

  // Validation summary
  const validCount = validationResult
    ? validationResult.totalRows - validationResult.errors.length
    : 0
  const hasErrors = validationResult && validationResult.errors.length > 0
  const canImport = validationResult && validCount > 0

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2 h-8 bg-gradient-to-b from-brand to-brand-gold rounded-full" />
              <h1 className="text-heading-xl text-fg">Bulk Student Import</h1>
            </div>
            <p className="text-body-md text-fg-muted ml-5">
              Import multiple students from a CSV file
            </p>
          </div>
          <Button variant="secondary" onClick={downloadTemplate}>
            <DownloadIcon className="w-4 h-4 mr-2" />
            Download Template
          </Button>
        </div>
      </section>

      {/* Progress Steps */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <div className="flex items-center gap-4">
          {[
            { key: 'upload', label: 'Upload File' },
            { key: 'preview', label: 'Preview & Validate' },
            { key: 'complete', label: 'Complete' },
          ].map((s, index) => {
            const isActive = step === s.key || (step === 'importing' && s.key === 'preview')
            const isComplete =
              (s.key === 'upload' && (step === 'preview' || step === 'importing' || step === 'complete')) ||
              (s.key === 'preview' && step === 'complete')

            return (
              <div key={s.key} className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-label-sm font-medium transition-colors ${
                    isComplete
                      ? 'bg-success text-white'
                      : isActive
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg-muted'
                  }`}
                >
                  {isComplete ? <CheckIcon className="w-4 h-4" /> : index + 1}
                </div>
                <span
                  className={`text-label-md ${
                    isActive || isComplete ? 'text-fg font-medium' : 'text-fg-muted'
                  }`}
                >
                  {s.label}
                </span>
                {index < 2 && (
                  <div
                    className={`w-16 h-0.5 ${
                      isComplete ? 'bg-success' : 'bg-border-light'
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Main Content */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        {step === 'upload' && (
          <Card padding="lg">
            <h2 className="text-heading-md text-fg mb-4">Upload CSV File</h2>

            <FileUpload
              onFileSelect={handleFileSelect}
              file={file}
              onRemove={handleRemoveFile}
            />

            {fileError && (
              <div className="mt-4 p-3 bg-error/10 border border-error/20 rounded-lg flex items-start gap-2">
                <ExclamationIcon className="w-5 h-5 text-error flex-shrink-0 mt-0.5" />
                <p className="text-body-sm text-error">{fileError}</p>
              </div>
            )}

            {file && (
              <div className="mt-6 flex justify-end">
                <Button
                  variant="primary"
                  onClick={handleValidate}
                  loading={validating}
                  loadingText="Validating..."
                >
                  <ValidateIcon className="w-4 h-4 mr-2" />
                  Validate & Preview
                </Button>
              </div>
            )}

            {/* Instructions */}
            <div className="mt-6 pt-6 border-t border-border-light">
              <h3 className="text-label-md text-fg font-medium mb-3">CSV Format Requirements</h3>
              <ul className="space-y-2 text-body-sm text-fg-muted">
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                  First row must contain column headers
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                  Required columns: first_name, last_name, email, student_id, program
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                  Optional columns: faculty, admission_year, phone
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                  Each row represents one student record
                </li>
              </ul>
            </div>
          </Card>
        )}

        {(step === 'preview' || step === 'importing') && validationResult && (
          <div className="space-y-6">
            {/* Validation Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Card padding="md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                    <FileIcon className="w-5 h-5 text-brand" />
                  </div>
                  <div>
                    <p className="text-label-xs text-fg-muted">Total Rows</p>
                    <p className="text-heading-md text-fg">{validationResult.totalRows}</p>
                  </div>
                </div>
              </Card>

              <Card padding="md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                    <CheckIcon className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-label-xs text-fg-muted">Valid</p>
                    <p className="text-heading-md text-success">{validCount}</p>
                  </div>
                </div>
              </Card>

              <Card padding="md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-error/10 flex items-center justify-center">
                    <ExclamationIcon className="w-5 h-5 text-error" />
                  </div>
                  <div>
                    <p className="text-label-xs text-fg-muted">Errors</p>
                    <p className="text-heading-md text-error">{validationResult.errors.length}</p>
                  </div>
                </div>
              </Card>

              <Card padding="md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                    <WarningIcon className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <p className="text-label-xs text-fg-muted">Warnings</p>
                    <p className="text-heading-md text-warning">{validationResult.warnings.length}</p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Preview Table */}
            <Card padding="lg">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-heading-md text-fg">Preview Data</h2>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={handleRemoveFile}>
                    <CloseIcon className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => setShowConfirmModal(true)}
                    disabled={!canImport}
                  >
                    <ImportIcon className="w-4 h-4 mr-2" />
                    Import {validCount} Students
                  </Button>
                </div>
              </div>

              {hasErrors && (
                <div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-lg flex items-start gap-2">
                  <ExclamationIcon className="w-5 h-5 text-error flex-shrink-0 mt-0.5" />
                  <p className="text-body-sm text-error">
                    {validationResult.errors.length} row(s) have errors and will be skipped during import.
                    Please fix the issues and re-upload, or proceed with importing valid rows only.
                  </p>
                </div>
              )}

              <PreviewTable
                data={validationResult.data}
                errors={validationResult.errors}
                warnings={validationResult.warnings}
              />
            </Card>
          </div>
        )}

        {step === 'complete' && (
          <Card padding="lg">
            <div className="text-center py-8">
              <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
                <CheckIcon className="w-10 h-10 text-success" />
              </div>
              <h2 className="text-heading-lg text-fg mb-2">Import Successful!</h2>
              <p className="text-body-md text-fg-muted mb-6">
                {validCount} students have been successfully imported.
              </p>
              <div className="flex items-center justify-center gap-4">
                <Button variant="secondary" onClick={handleStartNew}>
                  Import More Students
                </Button>
                <Link href="/university/students">
                  <Button variant="primary">
                    View Students
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        )}
      </section>

      {/* Import History */}
      <section className="animate-fade-up" style={{ animationDelay: '150ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-6 bg-brand-gold rounded-full" />
          <h2 className="text-heading-md text-fg">Import History</h2>
        </div>

        {historyLoading ? (
          <HistoryTableSkeleton />
        ) : importHistory.length > 0 ? (
          <div className="space-y-3">
            {importHistory.map((record) => (
              <ImportHistoryItem key={record.id} record={record} />
            ))}
          </div>
        ) : (
          <Card padding="lg">
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-surface-tertiary flex items-center justify-center mx-auto mb-4">
                <HistoryIcon className="w-8 h-8 text-fg-muted" />
              </div>
              <h3 className="text-label-lg text-fg mb-1">No import history</h3>
              <p className="text-body-sm text-fg-muted">
                Your past imports will appear here
              </p>
            </div>
          </Card>
        )}
      </section>

      {/* Confirm Modal */}
      <Modal
        open={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Confirm Import"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-body-md text-fg">
            You are about to import <strong>{validCount} students</strong> into your system.
          </p>

          {hasErrors && (
            <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg">
              <p className="text-body-sm text-warning">
                {validationResult?.errors.length} row(s) with errors will be skipped.
              </p>
            </div>
          )}

          <p className="text-body-sm text-fg-muted">
            This action cannot be undone. Students will receive invitation emails to set up their accounts.
          </p>
        </div>

        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowConfirmModal(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleConfirmImport}
            loading={importing}
            loadingText="Importing..."
          >
            Confirm Import
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  )
}

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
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

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function ValidateIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ImportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3 3m0 0l3-3m-3 3V2.25" />
    </svg>
  )
}

function ExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
  )
}

function HistoryIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}
