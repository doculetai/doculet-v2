'use client'

/**
 * Password Change Form Component
 *
 * Secure form for changing user password with validation.
 */

import { useState, type FormEvent } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { SettingsSection } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export interface PasswordChangeFormProps {
  /** Callback when password is changed */
  onChangePassword?: (currentPassword: string, newPassword: string) => Promise<void>
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Password Strength Indicator
// ============================================================================

function PasswordStrengthIndicator({ password }: { password: string }) {
  const getStrength = (pwd: string): { level: number; label: string; color: string } => {
    if (!pwd) return { level: 0, label: '', color: '' }

    let score = 0
    if (pwd.length >= 8) score++
    if (pwd.length >= 12) score++
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++
    if (/\d/.test(pwd)) score++
    if (/[^a-zA-Z0-9]/.test(pwd)) score++

    if (score <= 2) return { level: 1, label: 'Weak', color: 'bg-error' }
    if (score <= 3) return { level: 2, label: 'Fair', color: 'bg-warning' }
    if (score <= 4) return { level: 3, label: 'Good', color: 'bg-info' }
    return { level: 4, label: 'Strong', color: 'bg-success' }
  }

  const strength = getStrength(password)

  if (!password) return null

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-1 flex-1 rounded-full transition-colors ${
              level <= strength.level ? strength.color : 'bg-border-light'
            }`}
          />
        ))}
      </div>
      <p className={`text-label-xs ${
        strength.level <= 1 ? 'text-error' :
        strength.level <= 2 ? 'text-warning' :
        strength.level <= 3 ? 'text-info' : 'text-success'
      }`}>
        Password strength: {strength.label}
      </p>
    </div>
  )
}

// ============================================================================
// Password Change Form Component
// ============================================================================

export function PasswordChangeForm({
  onChangePassword,
  className,
}: PasswordChangeFormProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [showPasswords, setShowPasswords] = useState(false)

  const validateForm = (): string | null => {
    if (!currentPassword) return 'Current password is required'
    if (!newPassword) return 'New password is required'
    if (newPassword.length < 8) return 'Password must be at least 8 characters'
    if (newPassword === currentPassword) return 'New password must be different'
    if (newPassword !== confirmPassword) return 'Passwords do not match'
    return null
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setIsLoading(true)
    setError(null)
    setSuccess(false)

    try {
      if (onChangePassword) {
        await onChangePassword(currentPassword, newPassword)
      }
      setSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change password')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      <SettingsSection
        title="Change Password"
        description="Update your password to keep your account secure."
        footer={
          <div className="flex items-center justify-between">
            <div>
              {error && (
                <p className="text-body-xs text-error" role="alert">{error}</p>
              )}
              {success && (
                <p className="text-body-xs text-success" role="status">Password changed successfully!</p>
              )}
            </div>
            <Button type="submit" loading={isLoading} loadingText="Updating...">
              Update Password
            </Button>
          </div>
        }
      >
        <div className="space-y-4 max-w-md">
          <Input
            label="Current Password"
            type={showPasswords ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value)
              setError(null)
              setSuccess(false)
            }}
            required
            autoComplete="current-password"
          />

          <div>
            <Input
              label="New Password"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value)
                setError(null)
                setSuccess(false)
              }}
              required
              autoComplete="new-password"
              description="Must be at least 8 characters"
            />
            <PasswordStrengthIndicator password={newPassword} />
          </div>

          <Input
            label="Confirm New Password"
            type={showPasswords ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value)
              setError(null)
              setSuccess(false)
            }}
            required
            autoComplete="new-password"
            error={confirmPassword && newPassword !== confirmPassword ? 'Passwords do not match' : undefined}
          />

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
              className="w-4 h-4 rounded border-border text-brand focus:ring-brand/20"
            />
            <span className="text-body-sm text-fg-muted">Show passwords</span>
          </label>
        </div>
      </SettingsSection>
    </form>
  )
}

PasswordChangeForm.displayName = 'PasswordChangeForm'

export default PasswordChangeForm
