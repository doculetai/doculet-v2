'use client'

/**
 * TotpVerifyForm Component
 *
 * 6-digit TOTP verification form with support for backup codes.
 * Features auto-focus, paste support, and seamless digit entry.
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldCheck, Key, ArrowLeft } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import {
  totpVerifySchema,
  backupCodeSchema,
  type BackupCodeFormData,
} from './schemas'
import { getAuthErrorMessage } from './utils'
import type { TotpVerifyFormProps } from './types'

type InputMode = 'totp' | 'backup'

export function TotpVerifyForm({
  factorId: _factorId,
  pendingSessionToken,
  isSetupVerification = false,
  onSuccess,
  onCancel,
  showBackupCodeOption = true,
}: TotpVerifyFormProps) {
  const [inputMode, setInputMode] = useState<InputMode>('totp')
  const [formError, setFormError] = useState<string | null>(null)
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Backup code form
  const {
    register: registerBackup,
    handleSubmit: handleSubmitBackup,
    formState: { errors: backupErrors, isSubmitting: isBackupSubmitting },
    reset: resetBackup,
  } = useForm<BackupCodeFormData>({
    resolver: zodResolver(backupCodeSchema),
  })

  // Focus first input on mount when in TOTP mode
  useEffect(() => {
    if (inputMode === 'totp') {
      inputRefs.current[0]?.focus()
    }
  }, [inputMode])

  // Submit TOTP code
  const handleTotpSubmit = useCallback(async (code: string) => {
    setIsSubmitting(true)
    setFormError(null)

    try {
      // Validate the code format
      const result = totpVerifySchema.safeParse({ code })
      if (!result.success) {
        setFormError(result.error.issues[0]?.message ?? 'Invalid code')
        setIsSubmitting(false)
        return
      }

      // Call the TOTP verify API
      const response = await fetch('/api/v2/auth/totp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          pendingSessionToken: isSetupVerification ? undefined : pendingSessionToken,
          isSetupVerification,
        }),
      })

      const apiResult = await response.json()

      if (!response.ok) {
        const errorMessage = apiResult.errorCode
          ? getAuthErrorMessage(apiResult.errorCode)
          : apiResult.error || 'Invalid code. Please try again.'
        setFormError(errorMessage)
        // Clear digits on error
        setDigits(Array(6).fill(''))
        inputRefs.current[0]?.focus()
        return
      }

      // Success
      onSuccess?.()
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Invalid code. Please try again.'
      )
      // Clear digits on error
      setDigits(Array(6).fill(''))
      inputRefs.current[0]?.focus()
    } finally {
      setIsSubmitting(false)
    }
  }, [onSuccess, pendingSessionToken, isSetupVerification])

  // Handle digit input
  const handleDigitChange = useCallback(
    (index: number, value: string) => {
      // Only allow single digits
      const digit = value.replace(/\D/g, '').slice(-1)

      const newDigits = [...digits]
      newDigits[index] = digit
      setDigits(newDigits)
      setFormError(null)

      // Auto-advance to next input
      if (digit && index < 5) {
        inputRefs.current[index + 1]?.focus()
      }

      // Auto-submit when all digits are entered
      const code = newDigits.join('')
      if (code.length === 6 && !code.includes('')) {
        handleTotpSubmit(code)
      }
    },
    [digits, handleTotpSubmit]
  )

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      switch (e.key) {
        case 'Backspace':
          if (!digits[index] && index > 0) {
            e.preventDefault()
            const newDigits = [...digits]
            newDigits[index - 1] = ''
            setDigits(newDigits)
            inputRefs.current[index - 1]?.focus()
          }
          break

        case 'ArrowLeft':
          e.preventDefault()
          if (index > 0) {
            inputRefs.current[index - 1]?.focus()
          }
          break

        case 'ArrowRight':
          e.preventDefault()
          if (index < 5) {
            inputRefs.current[index + 1]?.focus()
          }
          break

        case 'Delete':
          e.preventDefault()
          const newDigits = [...digits]
          newDigits[index] = ''
          setDigits(newDigits)
          break
      }
    },
    [digits]
  )

  // Handle paste
  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault()
      const pastedData = e.clipboardData.getData('text')
      const pastedDigits = pastedData.replace(/\D/g, '').slice(0, 6)

      if (pastedDigits.length > 0) {
        const newDigits = [...digits]
        for (let i = 0; i < pastedDigits.length; i++) {
          newDigits[i] = pastedDigits[i] as string
        }
        setDigits(newDigits)
        setFormError(null)

        // Focus last filled input
        const focusIndex = Math.min(pastedDigits.length - 1, 5)
        inputRefs.current[focusIndex]?.focus()

        // Auto-submit if all 6 digits
        if (pastedDigits.length === 6) {
          handleTotpSubmit(pastedDigits)
        }
      }
    },
    [digits, handleTotpSubmit]
  )

  // Submit backup code
  const onBackupSubmit = useCallback(
    async (data: BackupCodeFormData) => {
      setFormError(null)

      try {
        // Note: Backup codes are typically verified through the same TOTP verify endpoint
        // or a separate backup code endpoint. For now, we'll use the TOTP verify endpoint
        // with the backup code. If a separate endpoint exists, it should be used here.
        const response = await fetch('/api/v2/auth/totp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: data.code.replace(/-/g, ''), // Remove dashes from backup code
            pendingSessionToken: isSetupVerification ? undefined : pendingSessionToken,
            isSetupVerification,
          }),
        })

        const apiResult = await response.json()

        if (!response.ok) {
          const errorMessage = apiResult.errorCode
            ? getAuthErrorMessage(apiResult.errorCode)
            : apiResult.error || 'Invalid backup code. Please try again.'
          setFormError(errorMessage)
          return
        }

        // Success
        onSuccess?.()
      } catch (err) {
        setFormError(
          err instanceof Error
            ? err.message
            : 'Invalid backup code. Please try again.'
        )
      }
    },
    [onSuccess, pendingSessionToken, isSetupVerification]
  )

  // Switch between TOTP and backup code modes
  const switchToBackup = () => {
    setInputMode('backup')
    setFormError(null)
    setDigits(Array(6).fill(''))
  }

  const switchToTotp = () => {
    setInputMode('totp')
    setFormError(null)
    resetBackup()
  }

  const hasError = Boolean(formError)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <div className="w-14 h-14 rounded-full bg-brand/10 flex items-center justify-center">
            {inputMode === 'totp' ? (
              <ShieldCheck className="w-7 h-7 text-brand" />
            ) : (
              <Key className="w-7 h-7 text-brand" />
            )}
          </div>
        </div>
        <h3 className="text-heading-md text-fg mb-2">
          {inputMode === 'totp'
            ? 'Two-factor authentication'
            : 'Use backup code'}
        </h3>
        <p className="text-body-sm text-fg-muted">
          {inputMode === 'totp'
            ? 'Enter the 6-digit code from your authenticator app'
            : 'Enter one of your backup codes'}
        </p>
      </div>

      {/* Form error */}
      {formError && (
        <div
          className="p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error animate-fade-in text-center"
          role="alert"
        >
          {formError}
        </div>
      )}

      {inputMode === 'totp' ? (
        <>
          {/* TOTP 6-digit input */}
          <div
            className="flex gap-2 justify-center"
            role="group"
            aria-label="Two-factor authentication code"
          >
            {Array.from({ length: 6 }, (_, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digits[index]}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                onFocus={(e) => e.target.select()}
                disabled={isSubmitting}
                autoComplete="one-time-code"
                aria-label={`Digit ${index + 1} of 6`}
                aria-invalid={hasError ? 'true' : undefined}
                className={cn(
                  // Base styles
                  'w-12 h-14',
                  'text-center font-mono text-heading-lg font-semibold',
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

          {/* Verify button (shown when loading) */}
          {isSubmitting && (
            <Button
              type="button"
              variant="primary"
              fullWidth
              loading
              loadingText="Verifying..."
              disabled
            >
              Verify
            </Button>
          )}

          {/* Backup code option */}
          {showBackupCodeOption && !isSubmitting && (
            <div className="text-center">
              <button
                type="button"
                onClick={switchToBackup}
                className={cn(
                  'text-body-sm text-fg-muted',
                  'hover:text-fg transition-colors',
                  'focus-ring rounded-md px-2 py-1'
                )}
              >
                Use a backup code instead
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Backup code form */}
          <form
            onSubmit={handleSubmitBackup(onBackupSubmit)}
            className="space-y-4"
            noValidate
          >
            <Input
              type="text"
              label="Backup code"
              placeholder="XXXX-XXXX"
              {...registerBackup('code')}
              error={backupErrors.code?.message}
              disabled={isBackupSubmitting}
              startIcon={<Key className="h-4 w-4" />}
              autoComplete="off"
              autoFocus
              className="font-mono tracking-wider"
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={isBackupSubmitting}
              loadingText="Verifying..."
            >
              Verify backup code
            </Button>
          </form>

          {/* Back to TOTP */}
          <div className="text-center">
            <button
              type="button"
              onClick={switchToTotp}
              className={cn(
                'inline-flex items-center gap-2',
                'text-body-sm text-fg-muted',
                'hover:text-fg transition-colors',
                'focus-ring rounded-md px-2 py-1'
              )}
            >
              <ArrowLeft className="w-4 h-4" />
              Use authenticator app
            </button>
          </div>
        </>
      )}

      {/* Cancel button */}
      {onCancel && (
        <div className="text-center pt-2 border-t border-border-light">
          <button
            type="button"
            onClick={onCancel}
            className={cn(
              'text-body-sm text-fg-muted',
              'hover:text-fg transition-colors',
              'focus-ring rounded-md px-2 py-1 mt-4'
            )}
          >
            Cancel and sign out
          </button>
        </div>
      )}
    </div>
  )
}

TotpVerifyForm.displayName = 'TotpVerifyForm'

export default TotpVerifyForm
