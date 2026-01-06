/**
 * UI Components
 *
 * Core UI component library with consistent prop patterns.
 * Built with WCAG 2.1 AA accessibility and dark mode support.
 */

// Types
export * from './types'

// Core components
export { Button, DangerButton } from './Button'
export type { ButtonProps } from './Button'
// Server-safe button variants (can be used in server components)
export { buttonVariants } from './button-variants'

export { Modal, ModalFooter } from './Modal'

export { Card, CardHeader, CardContent, CardFooter, StatCard } from './Card'

// Form components
export { Input } from './Input'
export type { InputProps } from './Input'

// Display components
export { Badge } from './Badge'
export type { BadgeProps } from './Badge'

// Data components
export { DataTable } from './DataTable'
export type {
  DataTableProps,
  ColumnDef,
  RowAction,
  SortDirection,
} from './DataTable'

// Feedback components
export { ToastProvider, useToast } from './Toast'
export type { ToastData, ToastVariant } from './Toast'

// Loading components
export { Skeleton } from './Skeleton'
export type { SkeletonProps } from './Skeleton'
export { LoadingState, CardLoadingState, TableLoadingState } from './LoadingState'
export type { LoadingStateProps } from './LoadingState'

// Error components
export { ErrorState, InlineErrorState } from './ErrorState'
export type { ErrorStateProps } from './ErrorState'
