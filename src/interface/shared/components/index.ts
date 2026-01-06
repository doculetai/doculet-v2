/**
 * Shared UI Components
 *
 * Re-exports UI components for use across feature modules.
 * Provides a centralized location for shared UI concerns.
 */

// Re-export all UI components from the existing ui directory
export {
  // Types
  type Size,
  type Variant,
  type BaseComponentProps,

  // Button components
  Button,
  DangerButton,
  type ButtonProps,
  buttonVariants,

  // Modal components
  Modal,
  ModalFooter,

  // Card components
  Card,
  CardHeader,
  CardContent,
  CardFooter,
  StatCard,

  // Form components
  Input,
  type InputProps,

  // Display components
  Badge,
  type BadgeProps,

  // Data components
  DataTable,
  type DataTableProps,
  type ColumnDef,
  type RowAction,
  type SortDirection,

  // Feedback components
  ToastProvider,
  useToast,
  type ToastData,
  type ToastVariant,

  // Loading components
  Skeleton,
  type SkeletonProps,
  LoadingState,
  CardLoadingState,
  TableLoadingState,
  type LoadingStateProps,

  // Error components
  ErrorState,
  InlineErrorState,
  type ErrorStateProps,
} from '@/interface/components/ui'
