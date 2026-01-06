'use client'

/**
 * Account Deletion Button Component
 *
 * Request account deletion with confirmation flow.
 */

import { useState, type FormEvent } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { SettingsSection } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export interface AccountDeletionButtonProps {
  /** User's email for confirmation */
  userEmail: string
  /** Callback to request account deletion */
  onRequestDeletion?: (password: string) => Promise<void>
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function ExclamationTriangleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

// ============================================================================
// Account Deletion Button Component
// ============================================================================

export function AccountDeletionButton({
  userEmail,
  onRequestDeletion,
  className,
}: AccountDeletionButtonProps) {
  const [step, setStep] = useState<'idle' | 'confirm' | 'final'>('idle')
  const [confirmText, setConfirmText] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirmationText = 'delete my account'

  const handleStartDeletion = () => {
    setStep('confirm')
    setError(null)
  }

  const handleConfirmStep = (e: FormEvent) => {
    e.preventDefault()
    if (confirmText.toLowerCase() !== confirmationText) {
      setError('Please type the confirmation text exactly as shown')
      return
    }
    setStep('final')
    setError(null)
  }

  const handleFinalDeletion = async (e: FormEvent) => {
    e.preventDefault()

    if (!password) {
      setError('Please enter your password')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      if (onRequestDeletion) {
        await onRequestDeletion(password)
      }
      // On success, the user would be logged out and redirected
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account')
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setStep('idle')
    setConfirmText('')
    setPassword('')
    setError(null)
  }

  return (
    <SettingsSection
      title="Delete Account"
      description="Permanently delete your account and all associated data. This action cannot be undone."
      danger
      className={className}
    >
      {/* Warning */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-error-bg border border-error/20 mb-6">
        <ExclamationTriangleIcon className="w-5 h-5 text-error flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-body-sm text-error font-medium">Warning</p>
          <ul className="text-body-xs text-fg-muted mt-1 space-y-1 list-disc list-inside">
            <li>All your documents and verifications will be permanently deleted</li>
            <li>Your trust score and verification history will be lost</li>
            <li>Any active sponsorships or connections will be terminated</li>
            <li>This action cannot be reversed</li>
          </ul>
        </div>
      </div>

      {/* Idle State */}
      {step === 'idle' && (
        <Button variant="danger" onClick={handleStartDeletion}>
          Delete My Account
        </Button>
      )}

      {/* Confirmation Step */}
      {step === 'confirm' && (
        <form onSubmit={handleConfirmStep} className="space-y-4 max-w-md">
          <div>
            <p className="text-body-sm text-fg mb-2">
              To confirm deletion, please type:{' '}
              <span className="font-mono font-medium text-error">{confirmationText}</span>
            </p>
            <Input
              value={confirmText}
              onChange={(e) => {
                setConfirmText(e.target.value)
                setError(null)
              }}
              placeholder={confirmationText}
              error={error ?? undefined}
              autoComplete="off"
            />
          </div>

          <div className="flex gap-3">
            <Button variant="secondary" onClick={handleCancel} type="button">
              Cancel
            </Button>
            <Button
              variant="danger"
              type="submit"
              disabled={confirmText.toLowerCase() !== confirmationText}
            >
              Continue
            </Button>
          </div>
        </form>
      )}

      {/* Final Confirmation */}
      {step === 'final' && (
        <form onSubmit={handleFinalDeletion} className="space-y-4 max-w-md">
          <div className="p-4 rounded-lg bg-surface-tertiary">
            <p className="text-body-sm text-fg mb-1">
              Account to be deleted:
            </p>
            <p className="text-body-sm text-fg-muted font-mono">
              {userEmail}
            </p>
          </div>

          <Input
            label="Enter your password to confirm"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError(null)
            }}
            error={error ?? undefined}
            autoComplete="current-password"
          />

          <div className="flex gap-3">
            <Button variant="secondary" onClick={handleCancel} type="button">
              Cancel
            </Button>
            <Button
              variant="danger"
              type="submit"
              loading={isLoading}
              loadingText="Deleting..."
            >
              Permanently Delete Account
            </Button>
          </div>
        </form>
      )}
    </SettingsSection>
  )
}

AccountDeletionButton.displayName = 'AccountDeletionButton'

export default AccountDeletionButton
