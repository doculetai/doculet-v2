/**
 * Button Variants Utility (Server-Safe)
 *
 * Pure function for generating button class names.
 * Can be used in both server and client components.
 */

import type { Intent, Size } from './types'

/**
 * Button variants configuration
 */
const variants: Record<Intent, string> = {
  primary:
    'bg-brand text-white hover:bg-brand-hover active:opacity-90 focus-ring',
  secondary:
    'bg-transparent text-fg border border-border-light hover:bg-surface-hover active:bg-surface-tertiary focus-ring',
  ghost:
    'bg-transparent text-fg-muted hover:bg-surface-hover hover:text-fg active:bg-surface-tertiary focus-ring',
  danger:
    'bg-error text-white hover:opacity-90 active:opacity-80 focus-ring',
  success:
    'bg-success text-white hover:opacity-90 active:opacity-80 focus-ring',
  warning:
    'bg-warning text-white hover:opacity-90 active:opacity-80 focus-ring',
  info: 'bg-info text-white hover:opacity-90 active:opacity-80 focus-ring',
  brand:
    'bg-gradient-brand text-white hover:opacity-90 active:opacity-80 focus-ring',
  outline:
    'bg-transparent text-fg border border-border hover:bg-surface-hover active:bg-surface-tertiary focus-ring',
}

/**
 * Size configurations
 */
const sizes: Record<Size, string> = {
  xs: 'h-7 px-2 text-label-xs gap-1',
  sm: 'h-8 px-3 text-label-sm gap-1.5',
  md: 'h-10 px-4 text-label-md gap-2',
  lg: 'h-12 px-6 text-body-lg gap-2',
  xl: 'h-14 px-8 text-body-lg gap-3',
}

/**
 * Icon-only size configurations
 */
const iconOnlySizes: Record<Size, string> = {
  xs: 'h-7 w-7',
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-14 w-14',
}

/**
 * Base button styles
 */
const baseStyles = [
  'inline-flex items-center justify-center',
  'font-medium rounded-md',
  'transition-all duration-150 ease-out',
  'outline-none',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ')

/**
 * Utility function to get button class names for use with Link or other elements.
 * This enables styling non-button elements (like Link) with button styles.
 * 
 * This is a server-safe version that can be used in both server and client components.
 */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  iconOnly = false,
  className = '',
}: {
  variant?: Intent
  size?: Size
  fullWidth?: boolean
  iconOnly?: boolean
  className?: string
} = {}): string {
  const sizeStyles = iconOnly ? iconOnlySizes[size] : sizes[size]
  const variantStyles = variants[variant]
  const widthStyles = fullWidth ? 'w-full' : ''

  return [baseStyles, sizeStyles, variantStyles, widthStyles, className]
    .filter(Boolean)
    .join(' ')
}

