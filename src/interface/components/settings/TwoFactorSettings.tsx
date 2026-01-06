'use client'

/**
 * Two-Factor Authentication Settings Component
 *
 * Enable/disable 2FA with QR code setup flow.
 */

import { useState } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { SettingsSection } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export interface TwoFactorSettingsProps {
  /** Whether 2FA is currently enabled */
  isEnabled: boolean
  /** Callback to enable 2FA */
  onEnable?: (verificationCode: string) => Promise<{ secret: string; qrCodeUrl: string }>
  /** Callback to disable 2FA */
  onDisable?: (password: string) => Promise<void>
  /** Callback to generate new secret/QR code */
  onGenerateSecret?: () => Promise<{ secret: string; qrCodeUrl: string }>
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Icons
// ============================================================================

function ShieldCheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  )
}

function ShieldExclamationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0-10.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.75c0 5.592 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.57-.598-3.75h-.152c-3.196 0-6.1-1.249-8.25-3.286zm0 13.036h.008v.008H12v-.008z" />
    </svg>
  )
}

// ============================================================================
// Two Factor Settings Component
// ============================================================================

export function TwoFactorSettings({
  isEnabled,
  onEnable,
  onDisable,
  onGenerateSecret,
  className,
}: TwoFactorSettingsProps) {
  const [step, setStep] = useState<'idle' | 'setup' | 'verify' | 'disable'>('idle')
  const [secret, setSecret] = useState<string | null>(null)
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null)
  const [verificationCode, setVerificationCode] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleStartSetup = async () => {
    setIsLoading(true)
    setError(null)

    try {
      if (onGenerateSecret) {
        const result = await onGenerateSecret()
        setSecret(result.secret)
        setQrCodeUrl(result.qrCodeUrl)
      } else {
        // Mock data for demo
        setSecret('JBSWY3DPEHPK3PXP')
        setQrCodeUrl('https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=otpauth://totp/Doculet:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Doculet')
      }
      setStep('setup')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate 2FA setup')
    } finally {
      setIsLoading(false)
    }
  }

  const handleVerifyAndEnable = async () => {
    if (verificationCode.length !== 6) {
      setError('Please enter a 6-digit code')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      if (onEnable) {
        await onEnable(verificationCode)
      }
      setStep('idle')
      setVerificationCode('')
      setSecret(null)
      setQrCodeUrl(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDisable = async () => {
    if (!password) {
      setError('Please enter your password')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      if (onDisable) {
        await onDisable(password)
      }
      setStep('idle')
      setPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable 2FA')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setStep('idle')
    setVerificationCode('')
    setPassword('')
    setSecret(null)
    setQrCodeUrl(null)
    setError(null)
  }

  return (
    <SettingsSection
      title="Two-Factor Authentication"
      description="Add an extra layer of security to your account using an authenticator app."
      className={className}
    >
      {/* Current Status */}
      {step === 'idle' && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
              isEnabled ? 'bg-success-bg' : 'bg-warning-bg'
            }`}>
              {isEnabled ? (
                <ShieldCheckIcon className="w-6 h-6 text-success" />
              ) : (
                <ShieldExclamationIcon className="w-6 h-6 text-warning" />
              )}
            </div>
            <div>
              <p className="text-body-sm text-fg font-medium">
                {isEnabled ? 'Two-factor authentication is enabled' : 'Two-factor authentication is not enabled'}
              </p>
              <p className="text-body-xs text-fg-muted mt-0.5">
                {isEnabled
                  ? 'Your account is protected with an authenticator app'
                  : 'Enable 2FA to add an extra layer of security'}
              </p>
            </div>
          </div>
          <Button
            variant={isEnabled ? 'danger' : 'primary'}
            onClick={() => isEnabled ? setStep('disable') : handleStartSetup()}
            loading={isLoading && step === 'idle'}
          >
            {isEnabled ? 'Disable' : 'Enable'}
          </Button>
        </div>
      )}

      {/* Setup Flow */}
      {step === 'setup' && qrCodeUrl && secret && (
        <div className="space-y-6">
          <div className="text-center">
            <h3 className="text-heading-sm text-fg mb-2">Scan QR Code</h3>
            <p className="text-body-sm text-fg-muted mb-4">
              Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
            </p>
            <div className="inline-block p-4 bg-white rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrCodeUrl}
                alt="2FA QR Code"
                className="w-48 h-48"
              />
            </div>
          </div>

          <div className="text-center">
            <p className="text-label-xs text-fg-muted mb-2">Or enter this code manually:</p>
            <code className="px-4 py-2 bg-surface-tertiary rounded-lg text-body-sm font-mono text-fg select-all">
              {secret}
            </code>
          </div>

          <div className="flex justify-center">
            <Button onClick={() => setStep('verify')}>
              Continue to Verification
            </Button>
          </div>
        </div>
      )}

      {/* Verification */}
      {step === 'verify' && (
        <div className="space-y-4 max-w-sm mx-auto text-center">
          <div>
            <h3 className="text-heading-sm text-fg mb-2">Verify Setup</h3>
            <p className="text-body-sm text-fg-muted">
              Enter the 6-digit code from your authenticator app
            </p>
          </div>

          <Input
            label="Verification Code"
            value={verificationCode}
            onChange={(e) => {
              setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))
              setError(null)
            }}
            placeholder="000000"
            maxLength={6}
            className="text-center text-lg tracking-widest"
            error={error ?? undefined}
            autoComplete="one-time-code"
          />

          <div className="flex gap-3 justify-center">
            <Button variant="secondary" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              onClick={handleVerifyAndEnable}
              loading={isLoading}
              disabled={verificationCode.length !== 6}
            >
              Verify & Enable
            </Button>
          </div>
        </div>
      )}

      {/* Disable Confirmation */}
      {step === 'disable' && (
        <div className="space-y-4 max-w-sm mx-auto">
          <div className="text-center">
            <h3 className="text-heading-sm text-fg mb-2">Disable Two-Factor Authentication</h3>
            <p className="text-body-sm text-fg-muted">
              Enter your password to disable 2FA. This will make your account less secure.
            </p>
          </div>

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError(null)
            }}
            required
            error={error ?? undefined}
            autoComplete="current-password"
          />

          <div className="flex gap-3 justify-center">
            <Button variant="secondary" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDisable}
              loading={isLoading}
            >
              Disable 2FA
            </Button>
          </div>
        </div>
      )}
    </SettingsSection>
  )
}

TwoFactorSettings.displayName = 'TwoFactorSettings'

export default TwoFactorSettings
