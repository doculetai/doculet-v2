'use client'

/**
 * Import API Hooks
 *
 * React Query hooks for bulk import operations (students, etc.)
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface ParsedStudent {
  firstName: string
  lastName: string
  email: string
  studentId: string
  program: string
  faculty?: string
  admissionYear?: string
  phone?: string
}

export interface ValidationError {
  row: number
  field: string
  message: string
  value?: string
}

export interface ValidationWarning {
  row: number
  field: string
  message: string
  value?: string
}

export interface ValidationResult {
  importId: string
  fileName: string
  totalRows: number
  data: ParsedStudent[]
  errors: ValidationError[]
  warnings: ValidationWarning[]
  isValid: boolean
}

export interface ImportRecord {
  id: string
  fileName: string
  totalRows: number
  successCount: number
  errorCount: number
  status: 'completed' | 'failed' | 'partial' | 'processing'
  errors?: ValidationError[]
  createdAt: string
  completedAt?: string
}

export interface ImportHistoryResponse {
  items: ImportRecord[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface ConfirmImportResult {
  importId: string
  successCount: number
  errorCount: number
  status: 'completed' | 'partial' | 'failed'
}

// ============================================================================
// Query Keys
// ============================================================================

export const importKeys = {
  all: () => ['imports'] as const,
  history: () => ['imports', 'history'] as const,
  detail: (id: string) => ['imports', 'detail', id] as const,
} as const

// ============================================================================
// Fetch Helper
// ============================================================================

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
  })

  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error?.message || data.error || 'An error occurred')
  }

  return data.data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch import history
 */
export function useImportHistory(page: number = 1, limit: number = 10) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  return useQuery({
    queryKey: importKeys.history(),
    queryFn: () =>
      fetchApi<ImportHistoryResponse>(
        `/api/v2/imports/history?${params.toString()}`,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      ),
    placeholderData: {
      items: [],
      total: 0,
      page: 1,
      limit: 10,
      hasMore: false,
    },
  })
}

/**
 * Fetch a single import record by ID
 */
export function useImportRecord(importId: string) {
  return useQuery({
    queryKey: importKeys.detail(importId),
    queryFn: () =>
      fetchApi<ImportRecord>(`/api/v2/imports/${importId}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    enabled: !!importId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Validate an import file (CSV)
 * Returns parsed data with validation errors/warnings
 */
export function useValidateImport() {
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/v2/imports/validate', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error?.message || data.error || 'Validation failed')
      }

      return data.data as ValidationResult
    },
  })
}

/**
 * Confirm and execute the import
 */
export function useConfirmImport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: { importId: string; skipErrors?: boolean }) =>
      fetchApi<ConfirmImportResult>(`/api/v2/imports/${data.importId}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ skipErrors: data.skipErrors ?? true }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: importKeys.history() })
    },
  })
}

/**
 * Cancel a pending import
 */
export function useCancelImportJob() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (importId: string) =>
      fetchApi<{ success: boolean }>(`/api/v2/imports/${importId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: importKeys.history() })
    },
  })
}

/**
 * Download import errors as CSV
 */
export function useDownloadImportErrors() {
  return useMutation({
    mutationFn: async (importId: string) => {
      const response = await fetch(`/api/v2/imports/${importId}/errors/download`, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error('Failed to download errors')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `import_errors_${importId}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      return { success: true }
    },
  })
}
