/**
 * Shared Types
 *
 * Common type definitions used across the interface layer.
 * Includes UI-specific types, component prop patterns, and shared utilities.
 */

// Re-export common types from UI
export type {
  Size,
  Variant,
  BaseComponentProps,
} from '@/interface/components/ui'

// ============================================================================
// Pagination Types
// ============================================================================

/**
 * Standard pagination parameters
 */
export interface PaginationParams {
  page: number
  limit: number
}

/**
 * Standard pagination response
 */
export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
  hasMore: boolean
}

/**
 * Generic paginated response
 */
export interface PaginatedResponse<T> {
  items: T[]
  pagination: PaginationMeta
}

// ============================================================================
// Sort Types
// ============================================================================

/**
 * Sort direction
 */
export type SortDirection = 'asc' | 'desc'

/**
 * Sort parameters
 */
export interface SortParams<T extends string = string> {
  sortBy: T
  sortOrder: SortDirection
}

// ============================================================================
// Filter Types
// ============================================================================

/**
 * Date range filter
 */
export interface DateRangeFilter {
  dateFrom?: string
  dateTo?: string
}

/**
 * Search filter
 */
export interface SearchFilter {
  search?: string
}

// ============================================================================
// Form Types
// ============================================================================

/**
 * Form field state
 */
export interface FieldState {
  value: string
  error?: string
  touched: boolean
}

/**
 * Form submission state
 */
export interface FormState {
  isSubmitting: boolean
  isValid: boolean
  errors: Record<string, string>
}

// ============================================================================
// Async State Types
// ============================================================================

/**
 * Generic async state
 */
export interface AsyncState<T> {
  data: T | null
  isLoading: boolean
  error: Error | null
}

/**
 * Generic async operation result
 */
export type AsyncResult<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E }

// ============================================================================
// Selection Types
// ============================================================================

/**
 * Single selection state
 */
export interface SingleSelection<T> {
  selected: T | null
  select: (item: T) => void
  clear: () => void
}

/**
 * Multiple selection state
 */
export interface MultipleSelection<T> {
  selected: T[]
  select: (item: T) => void
  deselect: (item: T) => void
  toggle: (item: T) => void
  selectAll: (items: T[]) => void
  clear: () => void
  isSelected: (item: T) => boolean
}

// ============================================================================
// Action Types
// ============================================================================

/**
 * Confirmation dialog data
 */
export interface ConfirmationDialogData {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'default' | 'danger'
}

/**
 * Notification data
 */
export interface NotificationData {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message?: string
  duration?: number
}
