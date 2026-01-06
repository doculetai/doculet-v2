'use client'

/**
 * TotpInput Component
 *
 * 6-digit TOTP (Time-based One-Time Password) code input.
 * Auto-advances focus between inputs and handles paste.
 */

import { useRef, useState, useCallback, type KeyboardEvent, type ClipboardEvent } from 'react'

import { cn } from '@/lib/utils'

export interface TotpInputProps {
  /** Number of digits (default: 6) */
  length?: number
  /** Called when all digits are entered */
  onComplete?: (code: string) => void
  /** Called on any change */
  onChange?: (code: string) => void
  /** Error state/message */
  error?: boolean | string
  /** Disabled state */
  disabled?: boolean
  /** Auto focus first input */
  autoFocus?: boolean
  /** Additional class names */
  className?: string
}

export function TotpInput({
  length = 6,
  onComplete,
  onChange,
  error,
  disabled = false,
  autoFocus = false,
  className,
}: TotpInputProps) {
  const [values, setValues] = useState<string[]>(Array(length).fill(''))
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  const hasError = Boolean(error)
  const errorMessage = typeof error === 'string' ? error : undefined

  const focusInput = useCallback((index: number) => {
    if (index >= 0 && index < length) {
      inputRefs.current[index]?.focus()
    }
  }, [length])

  const updateValue = useCallback(
    (index: number, value: string, newValues?: string[]) => {
      const updated = newValues ?? [...values]
      updated[index] = value

      setValues(updated)

      const code = updated.join('')
      onChange?.(code)

      if (code.length === length && !code.includes('')) {
        onComplete?.(code)
      }
    },
    [values, length, onChange, onComplete]
  )

  const handleChange = (index: number, value: string) => {
    // Only allow single digits
    const digit = value.replace(/\D/g, '').slice(-1)

    if (digit) {
      updateValue(index, digit)
      focusInput(index + 1)
    } else if (value === '') {
      updateValue(index, '')
    }
  }

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'Backspace':
        if (!values[index] && index > 0) {
          e.preventDefault()
          updateValue(index - 1, '')
          focusInput(index - 1)
        }
        break

      case 'ArrowLeft':
        e.preventDefault()
        focusInput(index - 1)
        break

      case 'ArrowRight':
        e.preventDefault()
        focusInput(index + 1)
        break

      case 'Delete':
        e.preventDefault()
        updateValue(index, '')
        break
    }
  }

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()

    const pastedData = e.clipboardData.getData('text')
    const digits = pastedData.replace(/\D/g, '').slice(0, length)

    if (digits.length > 0) {
      const newValues = [...values]
      for (let i = 0; i < digits.length; i++) {
        newValues[i] = digits[i] ?? ''
      }
      setValues(newValues)

      const code = newValues.join('')
      onChange?.(code)

      if (code.length === length) {
        onComplete?.(code)
      }

      // Focus last filled input or next empty
      const focusIndex = Math.min(digits.length, length - 1)
      focusInput(focusIndex)
    }
  }

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select()
  }

  return (
    <div className={className}>
      <div className="flex gap-2 justify-center" role="group" aria-label="One-time password">
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(el) => { inputRefs.current[index] = el }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            value={values[index]}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={handleFocus}
            disabled={disabled}
            autoFocus={autoFocus && index === 0}
            autoComplete="one-time-code"
            aria-label={`Digit ${index + 1} of ${length}`}
            aria-invalid={hasError ? 'true' : undefined}
            className={cn(
              // Base styles
              'w-12 h-14',
              'text-center text-heading-lg font-semibold',
              'rounded-lg',
              'transition-all duration-150 ease-out',
              'outline-none',

              // Border and background
              'bg-surface text-fg',
              'border-2',

              // Default state
              !hasError && [
                'border-border',
                'focus:border-brand focus:ring-2 focus:ring-brand/20',
              ],

              // Error state
              hasError && [
                'border-error',
                'focus:border-error focus:ring-2 focus:ring-error/20',
              ],

              // Disabled state
              'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface-tertiary'
            )}
          />
        ))}
      </div>

      {/* Error message */}
      {errorMessage && (
        <p className="text-body-xs text-error mt-2 text-center animate-fade-in" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  )
}

export default TotpInput
