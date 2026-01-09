'use client'

/**
 * Payment Callback Client Component
 *
 * Handles PayStack payment redirect and verifies payment status.
 * Shows loading state during verification and redirects to payment details.
 */

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useVerifyPayment } from '@/lib/react-query/hooks/payments'
import { Button, Card, CardContent, CardHeader } from '@/interface/components/ui'
import { CheckCircle2, XCircle, Clock } from 'lucide-react'

interface PaymentCallbackClientProps {
  reference: string
}

export function PaymentCallbackClient({ reference }: PaymentCallbackClientProps) {
  const router = useRouter()
  const [countdown, setCountdown] = useState(3)
  const [shouldRedirect, setShouldRedirect] = useState(false)

  // Verify payment
  const verifyPayment = useVerifyPayment()
  const verificationResult = verifyPayment.data
  const isLoading = verifyPayment.isPending

  // Auto-verify on mount
  useEffect(() => {
    if (reference && !verifyPayment.isPending && !verifyPayment.isSuccess && !verifyPayment.isError) {
      verifyPayment.mutate(reference)
    }
  }, [reference, verifyPayment])

  // Handle countdown and redirect
  useEffect(() => {
    if (verifyPayment.isSuccess && verificationResult) {
      // Intentional setState in effect - this triggers the redirect countdown
      setShouldRedirect(true)
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            router.push(`/student/payments/${reference}`)
            return 0
          }
          return prev - 1
        })
      }, 1000)

      return () => clearInterval(timer)
    }
    return undefined
  }, [verifyPayment.isSuccess, verificationResult, reference, router])

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Clock className="w-6 h-6 text-brand animate-spin" />
              <h2 className="text-heading-md text-fg">Verifying Payment</h2>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-body-md text-fg-muted">
              Please wait while we verify your payment...
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Error state
  if (verifyPayment.isError) {
    const errorMessage =
      verifyPayment.error instanceof Error
        ? verifyPayment.error.message
        : 'Failed to verify payment. Please try again.'

    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md border-status-error/20">
          <CardHeader>
            <div className="flex items-center gap-3">
              <XCircle className="w-6 h-6 text-status-error" />
              <h2 className="text-heading-md text-fg">Verification Failed</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-body-md text-fg-muted">{errorMessage}</p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => router.push('/student/credits')}
                className="flex-1"
              >
                Back to Credits
              </Button>
              <Button
                variant="primary"
                onClick={() => verifyPayment.mutate(reference)}
                disabled={verifyPayment.isPending}
                className="flex-1"
              >
                Retry Verification
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Success state
  const isVerified = verifyPayment.isSuccess && verificationResult?.verified
  const paymentStatus = verificationResult?.status || 'pending'

  if (isVerified && paymentStatus === 'success') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md border-status-success/20">
          <CardHeader>
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-status-success" />
              <h2 className="text-heading-md text-fg">Payment Successful</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-body-md text-fg-muted">
              Your payment has been verified and processed successfully.
            </p>
            {shouldRedirect && countdown > 0 && (
              <p className="text-body-sm text-fg-muted">
                Redirecting to payment details in {countdown} second{countdown !== 1 ? 's' : ''}...
              </p>
            )}
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => router.push('/student/credits')}
                className="flex-1"
              >
                Back to Credits
              </Button>
              <Button
                variant="primary"
                onClick={() => router.push(`/student/payments/${reference}`)}
                className="flex-1"
              >
                View Payment Details
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Payment failed or pending
  if (paymentStatus === 'failed') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md border-status-error/20">
          <CardHeader>
            <div className="flex items-center gap-3">
              <XCircle className="w-6 h-6 text-status-error" />
              <h2 className="text-heading-md text-fg">Payment Failed</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-body-md text-fg-muted">
              Your payment could not be processed. Please try again or contact support if the
              problem persists.
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => router.push('/student/credits')}
                className="flex-1"
              >
                Back to Credits
              </Button>
              <Button
                variant="primary"
                onClick={() => router.push('/student/credits')}
                className="flex-1"
              >
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Pending state
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-status-warning" />
            <h2 className="text-heading-md text-fg">Payment Pending</h2>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-body-md text-fg-muted">
            Your payment is being processed. This may take a few moments.
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => router.push('/student/credits')}
              className="flex-1"
            >
              Back to Credits
            </Button>
            <Button
              variant="primary"
              onClick={() => verifyPayment.mutate(reference)}
              disabled={verifyPayment.isPending}
              className="flex-1"
            >
              Check Status
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

