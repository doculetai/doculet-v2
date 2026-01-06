'use client'

/**
 * MagicLinkForm Component
 *
 * Magic link request form for passwordless authentication.
 * Shows email input, handles submission, and displays success state.
 */

import { useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { magicLinkSchema, type MagicLinkFormData } from './schemas'
import { getAuthErrorMessage } from './utils'
import type { MagicLinkFormProps } from './types'

export function MagicLinkForm({
  defaultEmail = '',
  onSuccess,
  onBackToLogin,
}: MagicLinkFormProps) {
  const [isSuccess, setIsSuccess] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    getValues,
  } = useForm<MagicLinkFormData>({
    resolver: zodResolver(magicLinkSchema),
    defaultValues: {
      email: defaultEmail,
    },
  })

  const onSubmit = useCallback(
    async (data: MagicLinkFormData) => {
      setFormError(null)

      try {
        // Call the magic link API
        const response = await fetch('/api/v2/auth/magic-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: data.email.trim(),
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          const errorMessage = result.errorCode
            ? getAuthErrorMessage(result.errorCode)
            : result.error || 'Failed to send magic link. Please try again.'
          setFormError(errorMessage)
          return
        }

        // Success
        setIsSuccess(true)
        onSuccess?.()
      } catch (err) {
        setFormError(
          err instanceof Error
            ? err.message
            : 'Failed to send magic link. Please try again.'
        )
      }
    },
    [onSuccess]
  )

  // Success state - show "check your email" message
  if (isSuccess) {
    const email = getValues('email')

    return (
      <div className="text-center animate-fade-in">
        {/* Success icon */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
        </div>

        {/* Success message */}
        <h3 className="text-heading-md text-fg mb-2">Check your email</h3>
        <p className="text-body-md text-fg-muted mb-2">
          We sent a magic link to
        </p>
        <p className="text-body-md text-fg font-medium mb-6">{email}</p>
        <p className="text-body-sm text-fg-muted mb-8">
          Click the link in your email to sign in. If you don&apos;t see it,
          check your spam folder.
        </p>

        {/* Back to login */}
        {onBackToLogin && (
          <button
            type="button"
            onClick={onBackToLogin}
            className={cn(
              'inline-flex items-center gap-2',
              'text-body-sm text-fg-muted',
              'hover:text-fg transition-colors',
              'focus-ring rounded-md px-2 py-1'
            )}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </button>
        )}
      </div>
    )
  }

  // Form state
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {/* Form error */}
      {formError && (
        <div
          className="p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error animate-fade-in"
          role="alert"
        >
          {formError}
        </div>
      )}

      {/* Description */}
      <p className="text-body-sm text-fg-muted text-center">
        Enter your email address and we&apos;ll send you a magic link to sign in
        instantly.
      </p>

      {/* Email field */}
      <Input
        type="email"
        label="Email address"
        placeholder="you@example.com"
        {...register('email')}
        error={errors.email?.message}
        disabled={isSubmitting}
        startIcon={<Mail className="h-4 w-4" />}
        autoComplete="email"
        autoFocus
        required
      />

      {/* Submit button */}
      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={isSubmitting}
        loadingText="Sending magic link..."
      >
        Send magic link
      </Button>

      {/* Back to login link */}
      {onBackToLogin && (
        <div className="text-center">
          <button
            type="button"
            onClick={onBackToLogin}
            className={cn(
              'inline-flex items-center gap-2',
              'text-body-sm text-fg-muted',
              'hover:text-fg transition-colors',
              'focus-ring rounded-md px-2 py-1'
            )}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </button>
        </div>
      )}
    </form>
  )
}

MagicLinkForm.displayName = 'MagicLinkForm'

export default MagicLinkForm
