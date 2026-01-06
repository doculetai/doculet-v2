'use client'

/**
 * Input Component
 *
 * A refined form input with support for labels, descriptions, icons,
 * and error states. Built with WCAG 2.1 AA accessibility in mind.
 *
 * @example
 * <Input label="Email" placeholder="you@example.com" />
 * <Input label="Password" type="password" error="Required" />
 * <Input startIcon={<Search />} placeholder="Search..." />
 */

import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

import { cn } from '@/lib/utils'
import type { FormFieldProps, Size } from './types'

/**
 * Size configurations for input heights and typography
 */
const sizeStyles: Record<Size, string> = {
  xs: 'h-7 px-2 text-body-xs',
  sm: 'h-8 px-2.5 text-body-sm',
  md: 'h-10 px-3 text-body-md',
  lg: 'h-12 px-4 text-body-lg',
  xl: 'h-14 px-5 text-body-lg',
}

/**
 * Icon container sizes to match input sizes
 */
const iconSizes: Record<Size, string> = {
  xs: '[&_svg]:w-3 [&_svg]:h-3',
  sm: '[&_svg]:w-3.5 [&_svg]:h-3.5',
  md: '[&_svg]:w-4 [&_svg]:h-4',
  lg: '[&_svg]:w-5 [&_svg]:h-5',
  xl: '[&_svg]:w-5 [&_svg]:h-5',
}

/**
 * Icon padding adjustments based on size
 */
const iconPadding: Record<Size, { start: string; end: string }> = {
  xs: { start: 'pl-7', end: 'pr-7' },
  sm: { start: 'pl-8', end: 'pr-8' },
  md: { start: 'pl-10', end: 'pr-10' },
  lg: { start: 'pl-12', end: 'pr-12' },
  xl: { start: 'pl-14', end: 'pr-14' },
}

/**
 * Input component props
 */
export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    FormFieldProps {
  /** Size variant */
  size?: Size
  /** Icon displayed at the start of input */
  startIcon?: ReactNode
  /** Icon displayed at the end of input */
  endIcon?: ReactNode
  /** Ref forwarding (React 19 pattern) */
  ref?: Ref<HTMLInputElement>
}

/**
 * Input component with refined styling and accessibility features
 */
export function Input({
  className,
  type = 'text',
  size = 'md',
  label,
  description,
  error,
  required,
  disabled,
  startIcon,
  endIcon,
  id,
  ref,
  ...props
}: InputProps) {
  // Support both startIcon and leftIcon for backward compatibility
  const effectiveStartIcon = startIcon

  // Derive state
  const hasError = Boolean(error)
  const errorMessage = typeof error === 'string' ? error : undefined
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)
  const descriptionId = description ? `${inputId}-description` : undefined
  const errorId = errorMessage ? `${inputId}-error` : undefined

  return (
    <div className="w-full">
      {/* Label */}
      {label && (
        <label
          htmlFor={inputId}
          className={cn(
            'block text-label-sm font-medium mb-1.5',
            'text-fg',
            'transition-colors duration-150',
            disabled && 'text-fg-disabled'
          )}
        >
          {label}
          {required && (
            <span className="text-error ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {/* Description */}
      {description && (
        <p
          id={descriptionId}
          className={cn(
            'text-body-sm text-fg-muted mb-2',
            'transition-colors duration-150'
          )}
        >
          {description}
        </p>
      )}

      {/* Input wrapper */}
      <div className="relative">
        {/* Start icon */}
        {effectiveStartIcon && (
          <div
            className={cn(
              'absolute left-3 top-1/2 -translate-y-1/2',
              'text-fg-muted pointer-events-none',
              'transition-colors duration-150',
              iconSizes[size],
              hasError && 'text-error'
            )}
            aria-hidden="true"
          >
            {effectiveStartIcon}
          </div>
        )}

        {/* Input element */}
        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          required={required}
          aria-invalid={hasError ? 'true' : undefined}
          aria-describedby={
            [descriptionId, errorId].filter(Boolean).join(' ') || undefined
          }
          className={cn(
            // Base styles
            'w-full font-sans',
            'bg-surface text-fg',
            'border border-border rounded-md',
            'placeholder:text-fg-placeholder',

            // Focus states - refined ring
            'outline-none',
            'focus:border-brand focus:ring-2 focus:ring-brand/20',

            // Transitions
            'transition-all duration-150 ease-out',

            // Disabled state
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'disabled:bg-surface-tertiary disabled:text-fg-disabled',

            // Error state
            hasError && [
              'border-error',
              'focus:border-error focus:ring-error/20',
              'placeholder:text-error/60',
            ],

            // Size
            sizeStyles[size],

            // Icon padding
            effectiveStartIcon && iconPadding[size].start,
            endIcon && iconPadding[size].end,

            className
          )}
          {...props}
        />

        {/* End icon */}
        {endIcon && (
          <div
            className={cn(
              'absolute right-3 top-1/2 -translate-y-1/2',
              'text-fg-muted pointer-events-none',
              'transition-colors duration-150',
              iconSizes[size],
              hasError && 'text-error'
            )}
            aria-hidden="true"
          >
            {endIcon}
          </div>
        )}
      </div>

      {/* Error message */}
      {errorMessage && (
        <p
          id={errorId}
          role="alert"
          className={cn(
            'text-body-xs text-error mt-1.5',
            'animate-fade-in'
          )}
        >
          {errorMessage}
        </p>
      )}
    </div>
  )
}

Input.displayName = 'Input'

export default Input
