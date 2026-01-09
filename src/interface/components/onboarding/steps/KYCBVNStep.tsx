'use client'

/**
 * KYCBVNStep Component
 *
 * BVN verification form (mock implementation):
 * - 11-digit BVN input with validation
 * - Security notice about data handling
 * - Mock verification flow
 */

import { useState, useCallback, type FormEvent, type ChangeEvent } from 'react'
import Link from 'next/link'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { Card, CardContent } from '@/interface/components/ui/Card'
import { cn } from '@/lib/utils'
import type { OnboardingFormData } from '../OnboardingProvider'

// ============================================================================
// Types
// ============================================================================

export interface KYCBVNStepProps {
  /** Called when step is complete */
  onComplete: (data?: Partial<OnboardingFormData>) => void
  /** Called when user clicks back */
  onBack?: () => void
  /** Called when user skips this step */
  onSkip: () => void
  /** Loading state */
  isLoading?: boolean
  /** Current form data */
  formData: OnboardingFormData
  /** Update form data */
  updateFormData: (data: Partial<OnboardingFormData>) => void
}

type VerificationStatus = 'idle' | 'verifying' | 'success' | 'error'

// ============================================================================
// Constants
// ============================================================================

const BVN_LENGTH = 11

// ============================================================================
// KYCBVNStep Component
// ============================================================================

export function KYCBVNStep({
  onComplete,
  onBack,
  onSkip,
  isLoading,
  formData,
  updateFormData,
}: KYCBVNStepProps) {
  // State
  const [bvn, setBvn] = useState(formData.bvn ?? '')
  const [error, setError] = useState<string | undefined>()
  const [status, setStatus] = useState<VerificationStatus>('idle')

  // Handle input change
  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const input = e.target.value.replace(/\D/g, '').slice(0, BVN_LENGTH)
      setBvn(input)
      if (error) setError(undefined)
    },
    [error]
  )

  // Validate input
  const validate = useCallback((): boolean => {
    if (!bvn) {
      setError('BVN is required')
      return false
    }
    if (bvn.length !== BVN_LENGTH) {
      setError(`BVN must be exactly ${BVN_LENGTH} digits`)
      return false
    }
    return true
  }, [bvn])

  // Handle verification (mock)
  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault()

      if (!validate()) return

      setStatus('verifying')

      try {
        // Mock API call - simulate verification
        await new Promise((resolve) => setTimeout(resolve, 2000))

        // Simulate success (in production, call actual verification API)
        setStatus('success')

        const bvnData: Partial<OnboardingFormData> = {
          bvn,
          bvnVerified: true,
        }

        updateFormData(bvnData)

        // Wait briefly to show success state
        await new Promise((resolve) => setTimeout(resolve, 1000))
        onComplete(bvnData)
      } catch {
        setStatus('error')
        setError('Verification failed. Please try again.')
      }
    },
    [bvn, validate, updateFormData, onComplete]
  )

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardContent>
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-brand-primary-subtle flex items-center justify-center">
            <BankIcon className="w-8 h-8 text-brand" />
          </div>
          <h1 className="text-heading-lg text-fg">Verify Your BVN</h1>
          <p className="text-body-md text-fg-muted mt-2 max-w-md mx-auto">
            Your Bank Verification Number helps us confirm your identity and protect your documents.
          </p>
        </div>

        {/* Security notice */}
        <div className="mb-6 p-4 bg-info/5 border border-info/20 rounded-lg flex gap-3">
          <ShieldIcon className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
          <div className="text-body-sm">
            <p className="font-medium text-fg">Your data is secure</p>
            <p className="text-fg-muted mt-1">
              We use bank-grade encryption and never store your full BVN. This
              verification is powered by Dojah, a CBN-licensed identity provider.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* BVN input */}
          <Input
            label="Bank Verification Number (BVN)"
            value={bvn}
            onChange={handleChange}
            error={error}
            placeholder="Enter your 11-digit BVN"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={BVN_LENGTH}
            required
            disabled={status === 'verifying' || status === 'success'}
            description="Your BVN is a unique 11-digit number issued by Nigerian banks. Dial *565*0# to retrieve it."
            startIcon={<BankIcon className="w-4 h-4" />}
            endIcon={
              status === 'success' ? (
                <CheckCircleIcon className="w-5 h-5 text-success" />
              ) : null
            }
            className={cn(
              status === 'success' && 'border-success focus:border-success'
            )}
          />

          {/* Verification status */}
          {status === 'verifying' && (
            <div className="flex items-center gap-3 p-4 bg-brand-primary-subtle rounded-lg">
              <LoadingSpinner className="w-5 h-5 text-brand" />
              <div>
                <p className="text-label-sm text-fg">Verifying your BVN...</p>
                <p className="text-body-xs text-fg-muted mt-0.5">
                  This usually takes a few seconds
                </p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="flex items-center gap-3 p-4 bg-success/10 border border-success/20 rounded-lg">
              <CheckCircleIcon className="w-5 h-5 text-success" />
              <div>
                <p className="text-label-sm text-fg">BVN verified successfully!</p>
                <p className="text-body-xs text-fg-muted mt-0.5">
                  Your identity has been confirmed
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            {onBack && (
              <Button
                type="button"
                variant="ghost"
                onClick={onBack}
                disabled={status === 'verifying' || isLoading}
                className="sm:w-auto"
              >
                Back
              </Button>
            )}
            <div className="flex-1 flex flex-col sm:flex-row gap-3 sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={onSkip}
                disabled={status === 'verifying' || isLoading}
              >
                Skip for now
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={status === 'verifying' || isLoading}
                loadingText="Verifying..."
                disabled={status === 'success' || bvn.length !== BVN_LENGTH}
              >
                Verify BVN
              </Button>
            </div>
          </div>
        </form>

        {/* Alternative options */}
        <div className="mt-8 pt-6 border-t border-border-light text-center">
          <p className="text-body-sm text-fg-muted">
            Having trouble finding your BVN?{' '}
            <Link href="/help/kyc" className="text-brand hover:underline">
              Get help
            </Link>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Icons
// ============================================================================

function BankIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z"
      />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
      />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  )
}

function LoadingSpinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn('animate-spin', className)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  )
}

export default KYCBVNStep
