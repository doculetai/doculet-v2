'use client'

/**
 * ResetPasswordForm Component
 *
 * New password form with React Hook Form + Zod validation.
 * Features password strength meter, confirm password field,
 * and handles token-based password reset.
 */

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { Lock, Eye, EyeOff, Check, CheckCircle, AlertTriangle } from 'lucide-react'

import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'
import { resetPasswordSchema, type ResetPasswordFormData } from './schemas'
import { getAuthErrorMessage } from './utils'
import type { ResetPasswordFormProps } from './types'

export function ResetPasswordForm({
  token,
  onSuccess,
  onExpired,
}: ResetPasswordFormProps) {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isExpired, setIsExpired] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  // Watch password for strength meter
  // eslint-disable-next-line react-hooks/incompatible-library -- React Hook Form's watch is expected to be used this way
  const watchedPassword = watch('password')
   
  const watchedConfirmPassword = watch('confirmPassword')

  // Check if passwords match for visual indicator
  const passwordsMatch =
    watchedPassword &&
    watchedConfirmPassword &&
    watchedPassword === watchedConfirmPassword

  const onSubmit = async (data: ResetPasswordFormData) => {
    setFormError(null)

    try {
      // Call the reset password API
      const response = await fetch('/api/v2/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          password: data.password,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        // Handle expired token
        if (result.errorCode === 'TOKEN_EXPIRED' || result.errorCode === 'TOKEN_INVALID') {
          setIsExpired(true)
          onExpired?.()
          return
        }

        const errorMessage = result.errorCode
          ? getAuthErrorMessage(result.errorCode)
          : result.error || 'An unexpected error occurred. Please try again.'
        setFormError(errorMessage)
        return
      }

      // Success
      setIsSuccess(true)
      onSuccess?.()

      // Redirect to login after a brief delay
      setTimeout(() => {
        router.push('/auth/login')
      }, 3000)
    } catch {
      setFormError('An unexpected error occurred. Please try again.')
    }
  }

  // Expired token state
  if (isExpired) {
    return (
      <div className="w-full text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-warning-bg flex items-center justify-center mb-6">
          <AlertTriangle className="h-8 w-8 text-warning" aria-hidden="true" />
        </div>

        <h2 className="text-heading-md font-semibold text-fg mb-2">
          Link expired
        </h2>

        <p className="text-body-md text-fg-muted mb-8">
          This password reset link has expired or is invalid. Please request a
          new one.
        </p>

        <Button
          type="button"
          variant="primary"
          fullWidth
          onClick={() => router.push('/auth/forgot-password')}
        >
          Request new link
        </Button>
      </div>
    )
  }

  // Success state
  if (isSuccess) {
    return (
      <div className="w-full text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-success-bg flex items-center justify-center mb-6">
          <CheckCircle className="h-8 w-8 text-success" aria-hidden="true" />
        </div>

        <h2 className="text-heading-md font-semibold text-fg mb-2">
          Password reset successful
        </h2>

        <p className="text-body-md text-fg-muted mb-8">
          Your password has been reset successfully. You will be redirected to
          the login page shortly.
        </p>

        <Button
          type="button"
          variant="primary"
          fullWidth
          onClick={() => router.push('/auth/login')}
        >
          Continue to login
        </Button>
      </div>
    )
  }

  // Form state
  return (
    <div className="w-full">
      <div className="text-center mb-6">
        <h2 className="text-heading-md font-semibold text-fg mb-2">
          Reset your password
        </h2>
        <p className="text-body-md text-fg-muted">
          Enter your new password below. Make sure it&apos;s strong and unique.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
        aria-label="Reset password form"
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

        {/* New password field */}
        <div>
          <Input
            type={showPassword ? 'text' : 'password'}
            label="New password"
            placeholder="Enter your new password"
            error={errors.password?.message}
            disabled={isSubmitting}
            startIcon={<Lock className="h-4 w-4" />}
            endIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-fg-muted hover:text-fg transition-colors pointer-events-auto"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
            autoComplete="new-password"
            autoFocus
            required
            aria-describedby={
              errors.password ? 'password-error' : 'password-requirements'
            }
            {...register('password')}
          />

          {/* Password strength meter */}
          <PasswordStrengthMeter
            password={watchedPassword || ''}
            showRequirements
          />
        </div>

        {/* Confirm password field */}
        <div className="relative">
          <Input
            type={showConfirmPassword ? 'text' : 'password'}
            label="Confirm new password"
            placeholder="Confirm your new password"
            error={errors.confirmPassword?.message}
            disabled={isSubmitting}
            startIcon={<Lock className="h-4 w-4" />}
            endIcon={
              <div className="flex items-center gap-1">
                {passwordsMatch && (
                  <Check
                    className="h-4 w-4 text-success"
                    aria-label="Passwords match"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="text-fg-muted hover:text-fg transition-colors pointer-events-auto"
                  tabIndex={-1}
                  aria-label={
                    showConfirmPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            }
            autoComplete="new-password"
            required
            aria-describedby={
              errors.confirmPassword ? 'confirmPassword-error' : undefined
            }
            {...register('confirmPassword')}
          />
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          loadingText="Resetting password..."
          className="mt-6"
        >
          Reset password
        </Button>
      </form>
    </div>
  )
}

ResetPasswordForm.displayName = 'ResetPasswordForm'

export default ResetPasswordForm
