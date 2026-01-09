'use client'

/**
 * LoginForm Component
 *
 * Email/password login form with React Hook Form + Zod validation.
 * Supports password visibility toggle, remember me, forgot password,
 * magic link option, and social sign-in.
 */

import { useState } from 'react'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { GoogleSignInButton } from './GoogleSignInButton'
import { SocialDivider } from './SocialDivider'
import { loginSchema, type LoginFormData, type LoginFormInput } from './schemas'
import { getAuthErrorMessage } from './utils'
import type { LoginFormProps, AuthActionResult } from './types'

export function LoginForm({
  defaultEmail = '',
  redirectTo,
  onSuccess,
  onMfaRequired,
  showRememberMe = true,
  showForgotPassword = true,
  showMagicLink = true,
}: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormInput, unknown, LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      email: defaultEmail,
      password: '',
      rememberMe: false,
    },
  })

  const onSubmit: SubmitHandler<LoginFormData> = async (data) => {
    // #region agent log
    // #endregion
    setFormError(null)

    try {
      // #region agent log
      // #endregion
      // Call the login API
      const response = await fetch('/api/v2/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email.trim(),
          password: data.password,
          rememberMe: data.rememberMe,
        }),
      })

      // #region agent log
      // #endregion

      const apiResponse = await response.json()

      // #region agent log
      // #endregion

      if (!response.ok) {
        const errorMessage = apiResponse.errorCode
          ? getAuthErrorMessage(apiResponse.errorCode)
          : apiResponse.error || 'An unexpected error occurred. Please try again.'
        // #region agent log
        // #endregion
        setFormError(errorMessage)
        // #region agent log
        // #endregion
        return
      }

      // API returns { success: true, data: { user, session } }
      // Transform to AuthActionResult format for the callback
      const result: AuthActionResult = {
        success: true,
        ...(apiResponse.data || {}),
        // Also include the full response for compatibility
        ...apiResponse,
      }

      // #region agent log
      // #endregion

      // Handle MFA requirement (if TOTP is required)
      if (result.requiresMfa && result.factorId) {
        onMfaRequired?.(result.factorId)
        return
      }

      // Success - pass the result with user data
      // #region agent log
      // #endregion
      onSuccess?.(result)
    } catch (_error) {
      // #region agent log
      // #endregion
      setFormError('An unexpected error occurred. Please try again.')
    }
  }

  return (
    <div className="w-full">
      {/* Google Sign In */}
      <GoogleSignInButton redirectTo={redirectTo} fullWidth size="lg" />

      <SocialDivider text="or sign in with email" />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
        aria-label="Login form"
      >
        {/* Form-level error */}
        {formError && (
          <div
            className="p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error animate-fade-in"
            role="alert"
            aria-live="polite"
            data-testid="error"
          >
            {/* #region agent log */}
            {(() => {
              return null;
            })()}
            {/* #endregion */}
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

        {/* Password field */}
        <div>
          <Input
            type={showPassword ? 'text' : 'password'}
            label="Password"
            placeholder="Enter your password"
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
            autoComplete="current-password"
            required
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
        </div>

        {/* Remember me and Forgot password row */}
        <div className="flex items-center justify-between">
          {/* Remember me checkbox */}
          {showRememberMe && (
            <label className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                className={cn(
                  'h-4 w-4 rounded border-border text-brand',
                  'focus:ring-2 focus:ring-brand/20 focus:ring-offset-0',
                  'transition-colors cursor-pointer'
                )}
                disabled={isSubmitting}
                {...register('rememberMe')}
              />
              <span className="text-body-sm text-fg-muted group-hover:text-fg transition-colors">
                Remember me
              </span>
            </label>
          )}

          {/* Forgot password link */}
          {showForgotPassword && (
            <Link
              href="/auth/forgot-password"
              className={cn(
                'text-body-sm text-brand hover:text-brand-hover',
                'underline-offset-4 hover:underline',
                'transition-colors focus-ring rounded'
              )}
            >
              Forgot password?
            </Link>
          )}
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          loadingText="Signing in..."
          className="mt-6"
        >
          Sign in
        </Button>

        {/* Magic link option */}
        {showMagicLink && (
          <div className="text-center">
            <Link
              href="/auth/magic-link"
              className={cn(
                'text-body-sm text-fg-muted hover:text-fg',
                'underline-offset-4 hover:underline',
                'transition-colors focus-ring rounded'
              )}
            >
              Sign in with magic link instead
            </Link>
          </div>
        )}
      </form>
    </div>
  )
}

LoginForm.displayName = 'LoginForm'

export default LoginForm
