/**
 * UI Component Types
 *
 * Shared type definitions for consistent component props.
 */

import type { ReactNode, ComponentPropsWithoutRef, ElementType } from 'react'

/**
 * Size variants for components
 */
export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/**
 * Intent/semantic variants for components
 */
export type Intent =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'ghost'
  | 'brand'
  | 'outline'

/**
 * Common props for form field components
 */
export interface FormFieldProps {
  /** Field label */
  label?: string
  /** Helper text below the field */
  description?: string
  /** Error state - boolean for styled state, string for error message */
  error?: boolean | string
  /** Mark field as required */
  required?: boolean
  /** Disable the field */
  disabled?: boolean
}

/**
 * Common props for overlay components (Modal, Drawer, Popover)
 */
export interface OverlayProps {
  /** Controlled open state */
  open?: boolean
  /** Callback when overlay should close */
  onClose?: () => void
  /** Alternative callback pattern for controlled state */
  onOpenChange?: (open: boolean) => void
}

/**
 * Props for components that can render as different elements
 */
export interface PolymorphicProps<E extends ElementType> {
  as?: E
}

/**
 * Helper type for polymorphic components
 */
export type PolymorphicComponentProps<
  E extends ElementType,
  P = object,
> = P &
  Omit<ComponentPropsWithoutRef<E>, keyof P> & {
    as?: E
  }

/**
 * Loading state props
 */
export interface LoadingProps {
  /** Show loading indicator */
  loading?: boolean
  /** Custom loading text */
  loadingText?: string
}

/**
 * Icon props for components that support icons
 */
export interface IconProps {
  /** Icon element to display at start */
  startIcon?: ReactNode
  /** Icon element to display at end */
  endIcon?: ReactNode
  /** Icon only mode (hides label, shows only icon) */
  iconOnly?: boolean
}

/**
 * Combine base props with HTML element props
 */
export type ComponentProps<
  E extends ElementType,
  P = object,
> = P & Omit<ComponentPropsWithoutRef<E>, keyof P>

/**
 * Status badge variants mapped to intents
 */
export const statusToIntent: Record<string, Intent> = {
  pending: 'warning',
  in_progress: 'info',
  verified: 'success',
  rejected: 'danger',
  expired: 'secondary',
  active: 'success',
  inactive: 'secondary',
  suspended: 'danger',
}

/**
 * Get intent from status
 */
export function getIntentFromStatus(status: string): Intent {
  return statusToIntent[status] ?? 'secondary'
}
