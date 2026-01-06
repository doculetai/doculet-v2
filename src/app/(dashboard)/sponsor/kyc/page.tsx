'use client'

/**
 * Sponsor KYC Page
 *
 * KYC verification flow for sponsors.
 */

import Link from 'next/link'
import { Button, Card, CardHeader, CardContent, Badge } from '@/interface/components/ui'
import { useIdentityVerificationStatus } from '@/lib/react-query/hooks/identity'
import {
  Shield,
  CheckCircle2,
  Clock,
  ArrowRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

type KYCStatus = 'not_started' | 'pending' | 'in_review' | 'approved' | 'rejected'

// ============================================================================
// Components
// ============================================================================

function KYCStepCard({
  step,
  status,
  title,
  description,
  actionUrl,
}: {
  step: number
  status: 'complete' | 'pending' | 'in_progress'
  title: string
  description: string
  actionUrl?: string
}) {
  return (
    <Card className={cn(status === 'complete' && 'border-status-success')}>
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
              status === 'complete'
                ? 'bg-status-success-subtle'
                : status === 'in_progress'
                  ? 'bg-status-info-subtle'
                  : 'bg-surface-tertiary'
            )}
          >
            {status === 'complete' ? (
              <CheckCircle2 className="w-5 h-5 text-status-success" />
            ) : status === 'in_progress' ? (
              <Clock className="w-5 h-5 text-status-info" />
            ) : (
              <span className="text-body-md font-semibold text-fg-muted">{step}</span>
            )}
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-fg mb-1">{title}</h4>
            <p className="text-body-sm text-fg-muted mb-3">{description}</p>
            {actionUrl && status !== 'complete' && (
              <Link href={actionUrl}>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  {status === 'in_progress' ? 'Continue' : 'Start'}
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function SponsorKYCPage() {
  const { data: verificationStatus, isLoading } = useIdentityVerificationStatus()

  // Determine status
  const status: KYCStatus = verificationStatus?.status === 'completed'
    ? 'approved'
    : verificationStatus?.status === 'in_progress'
      ? 'in_review'
      : verificationStatus?.bvnVerified || verificationStatus?.ninVerified
        ? 'pending'
        : 'not_started'

  const bvnVerified = verificationStatus?.bvnVerified ?? false
  const ninVerified = verificationStatus?.ninVerified ?? false
  const faceVerified = verificationStatus?.faceVerified ?? false

  // Calculate progress
  const steps = [
    { id: 'bvn', completed: bvnVerified },
    { id: 'nin', completed: ninVerified },
    { id: 'face', completed: faceVerified },
  ]
  const completedSteps = steps.filter((s) => s.completed).length
  const progress = Math.round((completedSteps / steps.length) * 100)

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl font-semibold text-fg mb-1">KYC Verification</h1>
        <p className="text-body-md text-fg-muted">
          Complete identity verification to unlock all sponsor features
        </p>
      </div>

      {/* Status Card */}
      <Card className={cn(status === 'approved' && 'border-status-success')}>
        <CardContent className="pt-6">
          <div className="flex items-center gap-6">
            <div className="flex-shrink-0">
              <div className="relative w-20 h-20">
                <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    className="text-border-light"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeDasharray={`${progress}, 100`}
                    className="text-brand"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-label-md font-semibold text-brand">
                    {progress}%
                  </span>
                </div>
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-heading-md font-semibold text-fg">Verification Progress</h3>
                {status === 'approved' && (
                  <Badge variant="success" className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </Badge>
                )}
                {status === 'in_review' && (
                  <Badge variant="warning" className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Under Review
                  </Badge>
                )}
              </div>
              <p className="text-body-sm text-fg-muted mb-4">
                {completedSteps} of {steps.length} steps completed ({progress}%)
              </p>
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-body-xs text-fg-muted">Completed</span>
                  <p className="text-heading-sm font-semibold text-status-success">
                    {completedSteps}
                  </p>
                </div>
                <div>
                  <span className="text-body-xs text-fg-muted">Remaining</span>
                  <p className="text-heading-sm font-semibold text-fg">
                    {steps.length - completedSteps}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Steps */}
      <div className="space-y-4">
        <KYCStepCard
          step={1}
          status={bvnVerified ? 'complete' : completedSteps === 0 ? 'pending' : 'in_progress'}
          title="BVN Verification"
          description="Verify your Bank Verification Number"
          actionUrl="/student/kyc"
        />
        <KYCStepCard
          step={2}
          status={ninVerified ? 'complete' : !bvnVerified ? 'pending' : 'in_progress'}
          title="NIN Verification"
          description="Verify your National Identification Number (Optional)"
          actionUrl="/student/kyc"
        />
        <KYCStepCard
          step={3}
          status={faceVerified ? 'complete' : !bvnVerified ? 'pending' : 'in_progress'}
          title="Face Verification"
          description="Complete liveness check and face matching"
          actionUrl="/student/kyc"
        />
      </div>

      {/* Benefits */}
      {status !== 'approved' && (
        <Card className="bg-brand-primary-subtle border-brand-primary/20">
          <CardHeader>
            <h2 className="text-heading-md font-semibold text-fg">Benefits of Verification</h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                  <Shield className="w-4 h-4 text-brand" />
                </div>
                <div>
                  <h4 className="font-medium text-fg mb-1">Higher Trust</h4>
                  <p className="text-body-sm text-fg-muted">
                    Verified sponsors are trusted more by students and universities
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-brand" />
                </div>
                <div>
                  <h4 className="font-medium text-fg mb-1">Faster Processing</h4>
                  <p className="text-body-sm text-fg-muted">
                    Verified sponsors can process attestations faster
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

