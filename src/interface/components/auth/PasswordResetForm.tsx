'use client'

/**
 * PasswordResetForm Component
 *
 * New password form with confirmation field.
 * Used on the reset-password page after clicking email link.
 */

import { useState, useCallback } from 'react'
import { Lock, Eye, EyeOff, Check } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'

export interface PasswordResetFormData {
  password: string
  confirmPassword: string
}

export interface PasswordResetFormErrors {
  password?: string
  confirmPassword?: string
  form?: string
}

export interface PasswordResetFormProps {
  /** Called when form is submitted with valid data */
  onSubmit?: (data: PasswordResetFormData) => void | Promise<void>
  /** Disabled state */
  disabled?: boolean
  /** Additional class names */
  className?: string
}

export function PasswordResetForm({
  onSubmit,
  disabled = false,
  className,
}: PasswordResetFormProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<PasswordResetFormErrors>({})
  const [isLoading, setIsLoading] = useState(false)

  const validatePassword = (value: string): string | undefined => {
    if (!value) {
      return 'Password is required'
    }
    if (value.length < 8) {
      return 'Password must be at least 8 characters'
    }
    if (!/[A-Z]/.test(value)) {
      return 'Password must contain at least one uppercase letter'
    }
    if (!/[a-z]/.test(value)) {
      return 'Password must contain at least one lowercase letter'
    }
    if (!/[0-9]/.test(value)) {
      return 'Password must contain at least one number'
    }
    return undefined
  }

  const validateConfirmPassword = (value: string, passwordValue: string): string | undefined => {
    if (!value) {
      return 'Please confirm your password'
    }
    if (value !== passwordValue) {
      return 'Passwords do not match'
    }
    return undefined
  }

  const validate = useCallback((): boolean => {
    const newErrors: PasswordResetFormErrors = {}

    const passwordError = validatePassword(password)
    if (passwordError) newErrors.password = passwordError

    const confirmError = validateConfirmPassword(confirmPassword, password)
    if (confirmError) newErrors.confirmPassword = confirmError

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [password, confirmPassword])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    if (!validate()) return

    if (!onSubmit) return

    setIsLoading(true)
    try {
      await onSubmit({ password, confirmPassword })
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Failed to reset password',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const clearFieldError = (field: keyof PasswordResetFormErrors) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  // Password strength indicator
  const getPasswordStrength = (): { score: number; label: string; color: string } => {
    if (!password) return { score: 0, label: '', color: '' }

    let score = 0
    if (password.length >= 8) score++
    if (password.length >= 12) score++
    if (/[A-Z]/.test(password)) score++
    if (/[a-z]/.test(password)) score++
    if (/[0-9]/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++

    if (score <= 2) return { score, label: 'Weak', color: 'bg-error' }
    if (score <= 4) return { score, label: 'Fair', color: 'bg-warning' }
    return { score, label: 'Strong', color: 'bg-success' }
  }

  const passwordStrength = getPasswordStrength()

  // Check if passwords match (for visual indicator)
  const passwordsMatch = password && confirmPassword && password === confirmPassword

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-4', className)} noValidate>
      {/* Form error */}
      {errors.form && (
        <div
          className="p-3 rounded-lg bg-error-bg border border-[var(--status-error-border)] text-body-sm text-error animate-fade-in"
          role="alert"
        >
          {errors.form}
        </div>
      )}

      {/* New password field */}
      <div>
        <Input
          type={showPassword ? 'text' : 'password'}
          label="New password"
          placeholder="Enter your new password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            clearFieldError('password')
          }}
          error={errors.password}
          disabled={disabled || isLoading}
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
        />

        {/* Password strength indicator */}
        {password && (
          <div className="mt-2 animate-fade-in">
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1 bg-surface-tertiary rounded-full overflow-hidden">
                <div
                  className={cn('h-full transition-all duration-300', passwordStrength.color)}
                  style={{ width: `${(passwordStrength.score / 6) * 100}%` }}
                />
              </div>
              <span className="text-label-xs text-fg-muted">{passwordStrength.label}</span>
            </div>
            <p className="text-body-xs text-fg-muted mt-1">
              Use 8+ characters with uppercase, lowercase, and numbers
            </p>
          </div>
        )}
      </div>

      {/* Confirm password field */}
      <div className="relative">
        <Input
          type={showConfirmPassword ? 'text' : 'password'}
          label="Confirm password"
          placeholder="Confirm your new password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value)
            clearFieldError('confirmPassword')
          }}
          error={errors.confirmPassword}
          disabled={disabled || isLoading}
          startIcon={<Lock className="h-4 w-4" />}
          endIcon={
            <div className="flex items-center gap-1">
              {passwordsMatch && (
                <Check className="h-4 w-4 text-success" aria-label="Passwords match" />
              )}
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="text-fg-muted hover:text-fg transition-colors pointer-events-auto"
                tabIndex={-1}
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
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
        />
      </div>

      {/* Submit button */}
      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={isLoading}
        loadingText="Resetting password..."
        disabled={disabled}
        className="mt-6"
      >
        Reset password
      </Button>
    </form>
  )
}

export default PasswordResetForm
