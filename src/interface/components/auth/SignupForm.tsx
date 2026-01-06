'use client'

/**
 * SignupForm Component
 *
 * Registration form with React Hook Form + Zod validation.
 * Features role selection via Radix UI tabs, name fields,
 * password with strength meter, and terms acceptance.
 */

import { useState } from 'react'
import { useForm, Controller, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import * as Tabs from '@radix-ui/react-tabs'
import { Mail, Lock, Eye, EyeOff, User, Check, GraduationCap, Users, Building2 } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { GoogleSignInButton } from './GoogleSignInButton'
import { SocialDivider } from './SocialDivider'
import { PasswordStrengthMeter } from './PasswordStrengthMeter'
import { signupSchema, type SignupFormData } from './schemas'
import { getAuthErrorMessage } from './utils'
import type {
  SignupFormProps,
  AuthActionResult,
} from './types'

/** Role type for signup form (excludes admin) */
type SignupRole = 'student' | 'sponsor' | 'university'

/**
 * Role configuration for tabs
 */
interface RoleTabConfig {
  value: SignupRole
  label: string
  description: string
  icon: React.ReactNode
}

const ROLE_TABS: RoleTabConfig[] = [
  {
    value: 'student',
    label: 'Student',
    description: 'Verify your financial documents for university applications',
    icon: <GraduationCap className="h-5 w-5" />,
  },
  {
    value: 'sponsor',
    label: 'Sponsor',
    description: 'Manage sponsorship and attestations for students',
    icon: <Users className="h-5 w-5" />,
  },
  {
    value: 'university',
    label: 'University',
    description: 'Verify student financial documentation',
    icon: <Building2 className="h-5 w-5" />,
  },
]

export function SignupForm({
  defaultRole,
  inviteToken,
  redirectTo,
  onSuccess,
  showTermsLink = true,
  allowedRoles = ['student', 'sponsor', 'university'],
}: SignupFormProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Filter roles based on allowedRoles
  const availableRoles = ROLE_TABS.filter((role) =>
    allowedRoles.includes(role.value)
  )

  const {
    register,
    handleSubmit,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    mode: 'onBlur',
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
      role: defaultRole || availableRoles[0]?.value || 'student',
      acceptTerms: false,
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

  const onSubmit: SubmitHandler<SignupFormData> = async (data) => {
    setFormError(null)

    try {
      // Call the signup API
      const response = await fetch('/api/v2/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email.trim(),
          password: data.password,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          role: data.role,
          acceptTerms: data.acceptTerms,
          inviteToken,
        }),
      })

      const result: AuthActionResult = await response.json()

      if (!response.ok) {
        const errorMessage = result.errorCode
          ? getAuthErrorMessage(result.errorCode)
          : result.error || 'An unexpected error occurred. Please try again.'
        setFormError(errorMessage)
        return
      }

      // Success
      onSuccess?.(result)
    } catch {
      setFormError('An unexpected error occurred. Please try again.')
    }
  }

  return (
    <div className="w-full">
      {/* Google Sign In */}
      <GoogleSignInButton redirectTo={redirectTo} fullWidth size="lg" />

      <SocialDivider text="or create account with email" />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
        aria-label="Sign up form"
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

        {/* Role selection tabs */}
        <div>
          <label className="block text-label-sm font-medium text-fg mb-2">
            I am a
            <span className="text-error ml-0.5" aria-hidden="true">
              *
            </span>
          </label>

          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <Tabs.Root
                value={field.value}
                onValueChange={(value) => field.onChange(value as SignupRole)}
                className="w-full"
              >
                <Tabs.List
                  className={cn(
                    'flex w-full rounded-lg p-1',
                    'bg-surface-tertiary',
                    'border border-border-light'
                  )}
                  aria-label="Select account type"
                >
                  {availableRoles.map((role) => (
                    <Tabs.Trigger
                      key={role.value}
                      value={role.value}
                      disabled={isSubmitting}
                      className={cn(
                        'flex-1 flex items-center justify-center gap-2',
                        'px-3 py-2.5 rounded-md',
                        'text-label-sm font-medium',
                        'transition-all duration-150 ease-out',
                        'outline-none',
                        // Default state
                        'text-fg-muted',
                        'hover:text-fg hover:bg-surface-hover',
                        // Selected state
                        'data-[state=active]:bg-surface data-[state=active]:text-brand',
                        'data-[state=active]:shadow-sm',
                        // Focus state
                        'focus-visible:ring-2 focus-visible:ring-brand/20',
                        // Disabled state
                        'disabled:opacity-50 disabled:cursor-not-allowed'
                      )}
                    >
                      {role.icon}
                      <span>{role.label}</span>
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>

                {/* Role descriptions */}
                {availableRoles.map((role) => (
                  <Tabs.Content
                    key={role.value}
                    value={role.value}
                    className="mt-3 animate-fade-in"
                  >
                    <p className="text-body-sm text-fg-muted bg-surface-secondary rounded-lg px-3 py-2">
                      {role.description}
                    </p>
                  </Tabs.Content>
                ))}
              </Tabs.Root>
            )}
          />

          {errors.role && (
            <p
              className="text-body-xs text-error mt-1.5 animate-fade-in"
              role="alert"
            >
              {errors.role.message}
            </p>
          )}
        </div>

        {/* Name fields */}
        <div className="grid grid-cols-2 gap-3">
          <Input
            type="text"
            label="First name"
            placeholder="John"
            error={errors.firstName?.message}
            disabled={isSubmitting}
            startIcon={<User className="h-4 w-4" />}
            autoComplete="given-name"
            required
            aria-describedby={errors.firstName ? 'firstName-error' : undefined}
            {...register('firstName')}
          />
          <Input
            type="text"
            label="Last name"
            placeholder="Doe"
            error={errors.lastName?.message}
            disabled={isSubmitting}
            autoComplete="family-name"
            required
            aria-describedby={errors.lastName ? 'lastName-error' : undefined}
            {...register('lastName')}
          />
        </div>

        {/* Email field */}
        <Input
          type="email"
          label="Email"
          placeholder="you@example.com"
          error={errors.email?.message}
          disabled={isSubmitting}
          startIcon={<Mail className="h-4 w-4" />}
          autoComplete="email"
          required
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...register('email')}
        />

        {/* Password field with strength meter */}
        <div>
          <Input
            type={showPassword ? 'text' : 'password'}
            label="Password"
            placeholder="Create a password"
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
            required
            aria-describedby={errors.password ? 'password-error' : 'password-requirements'}
            {...register('password')}
          />

          {/* Password strength meter */}
          <PasswordStrengthMeter password={watchedPassword || ''} showRequirements />
        </div>

        {/* Confirm password field */}
        <div className="relative">
          <Input
            type={showConfirmPassword ? 'text' : 'password'}
            label="Confirm password"
            placeholder="Confirm your password"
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

        {/* Terms checkbox */}
        <div>
          <Controller
            name="acceptTerms"
            control={control}
            render={({ field }) => (
              <label className="flex items-start gap-3 cursor-pointer group">
                <div className="relative mt-0.5">
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={isSubmitting}
                    className="sr-only peer"
                    aria-describedby={
                      errors.acceptTerms ? 'terms-error' : undefined
                    }
                  />
                  <div
                    className={cn(
                      'w-5 h-5 rounded border-2 transition-all',
                      'flex items-center justify-center',
                      field.value
                        ? 'bg-brand border-brand'
                        : 'bg-surface border-border group-hover:border-border-medium',
                      errors.acceptTerms && !field.value && 'border-error',
                      'peer-focus-visible:ring-2 peer-focus-visible:ring-brand/20'
                    )}
                  >
                    {field.value && <Check className="h-3 w-3 text-white" />}
                  </div>
                </div>
                <span className="text-body-sm text-fg-muted">
                  I agree to the{' '}
                  {showTermsLink ? (
                    <>
                      <Link
                        href="/terms"
                        className="text-brand hover:underline"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link
                        href="/privacy"
                        className="text-brand hover:underline"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Privacy Policy
                      </Link>
                    </>
                  ) : (
                    'Terms of Service and Privacy Policy'
                  )}
                </span>
              </label>
            )}
          />
          {errors.acceptTerms && (
            <p
              id="terms-error"
              className="text-body-xs text-error mt-1.5 animate-fade-in"
              role="alert"
            >
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          loadingText="Creating account..."
          className="mt-6"
        >
          Create account
        </Button>
      </form>
    </div>
  )
}

SignupForm.displayName = 'SignupForm'

export default SignupForm
