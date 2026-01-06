'use client'

/**
 * ForgotPasswordForm Component
 *
 * Password reset request form with React Hook Form + Zod validation.
 * Shows success state with "check your email" message after submission.
 */

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { forgotPasswordSchema, type ForgotPasswordFormData } from './schemas'
import { getAuthErrorMessage } from './utils'
import type { ForgotPasswordFormProps } from './types'

export function ForgotPasswordForm({
  defaultEmail = '',
  onSuccess,
  onBackToLogin,
}: ForgotPasswordFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState<string>('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onBlur',
    defaultValues: {
      email: defaultEmail,
    },
  })

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setFormError(null)

    try {
      // Call the forgot password API
      const response = await fetch('/api/v2/auth/password-reset', {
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
          : result.error || 'An unexpected error occurred. Please try again.'
        setFormError(errorMessage)
        return
      }

      // Success - show check email message
      setSubmittedEmail(data.email.trim())
      setIsSuccess(true)
      onSuccess?.()
    } catch {
      setFormError('An unexpected error occurred. Please try again.')
    }
  }

  // Success state - show "check your email" message
  if (isSuccess) {
    return (
      <div className="w-full text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-success-bg flex items-center justify-center mb-6">
          <CheckCircle className="h-8 w-8 text-success" aria-hidden="true" />
        </div>

        <h2 className="text-heading-md font-semibold text-fg mb-2">
          Check your email
        </h2>

        <p className="text-body-md text-fg-muted mb-6">
          We&apos;ve sent a password reset link to{' '}
          <span className="font-medium text-fg">{submittedEmail}</span>
        </p>

        <p className="text-body-sm text-fg-muted mb-8">
          Didn&apos;t receive the email? Check your spam folder or{' '}
          <button
            type="button"
            onClick={() => {
              setIsSuccess(false)
              setFormError(null)
            }}
            className="text-brand hover:underline underline-offset-4"
          >
            try again
          </button>
        </p>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={onBackToLogin}
          startIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back to login
        </Button>
      </div>
    )
  }

  // Form state
  return (
    <div className="w-full">
      <div className="text-center mb-6">
        <h2 className="text-heading-md font-semibold text-fg mb-2">
          Forgot your password?
        </h2>
        <p className="text-body-md text-fg-muted">
          Enter your email address and we&apos;ll send you a link to reset your
          password.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
        aria-label="Forgot password form"
      >
        {/* Form-level error */}
        {formError && (
          <div
            className="p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error animate-fade-in"
            role="alert"
            aria-live="polite"
          >
            {formError}
          </div>
        )}

        {/* Email field */}
        <Input
          type="email"
          label="Email"
          placeholder="you@example.com"
          error={errors.email?.message}
          disabled={isSubmitting}
          startIcon={<Mail className="h-4 w-4" />}
          autoComplete="email"
          autoFocus
          required
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...register('email')}
        />

        {/* Submit button */}
        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          loadingText="Sending reset link..."
          className="mt-6"
        >
          Send reset link
        </Button>

        {/* Back to login link */}
        <div className="text-center pt-2">
          {onBackToLogin ? (
            <button
              type="button"
              onClick={onBackToLogin}
              className={cn(
                'inline-flex items-center gap-2',
                'text-body-sm text-fg-muted hover:text-fg',
                'transition-colors focus-ring rounded'
              )}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to login
            </button>
          ) : (
            <Link
              href="/auth/login"
              className={cn(
                'inline-flex items-center gap-2',
                'text-body-sm text-fg-muted hover:text-fg',
                'transition-colors focus-ring rounded'
              )}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to login
            </Link>
          )}
        </div>
      </form>
    </div>
  )
}

ForgotPasswordForm.displayName = 'ForgotPasswordForm'

export default ForgotPasswordForm
