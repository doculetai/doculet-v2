import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge Tailwind CSS classes with intelligent conflict resolution.
 * Combines clsx for conditional classes with tailwind-merge for
 * proper handling of Tailwind class conflicts.
 *
 * @example
 * cn('px-4 py-2', isActive && 'bg-brand', className)
 * cn('text-sm', { 'font-bold': isBold }, 'text-fg')
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

// Re-export utility modules for convenience
export * from './utils/currency'
export * from './utils/dates'
export * from './utils/status'
