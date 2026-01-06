'use client'

/**
 * Student Verify Page
 *
 * Identity verification page that redirects to KYC or provides quick verification options.
 */

import Link from 'next/link'
import { Button, Card, CardHeader, CardContent, Badge } from '@/interface/components/ui'
import { useIdentityVerificationStatus } from '@/lib/react-query/hooks/identity'
import {
  Shield,
  CheckCircle2,
  ArrowRight,
  User,
  Building2,
  Camera,
  AlertCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Components
// ============================================================================

function VerificationStatusCard({
  status,
  bvnVerified,
  ninVerified,
  faceVerified,
}: {
  status: string
  bvnVerified: boolean
  ninVerified: boolean
  faceVerified: boolean
}) {
  const isComplete = status === 'completed'
  const isInProgress = status === 'in_progress' || bvnVerified || ninVerified || faceVerified

  return (
    <Card className={cn(isComplete && 'border-status-success')}>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center',
              isComplete
                ? 'bg-status-success-subtle'
                : isInProgress
                  ? 'bg-status-info-subtle'
                  : 'bg-surface-tertiary'
            )}
          >
            {isComplete ? (
              <CheckCircle2 className="w-6 h-6 text-status-success" />
            ) : (
              <Shield className="w-6 h-6 text-fg-muted" />
            )}
          </div>
          <div>
            <h3 className="text-heading-md font-semibold text-fg">Identity Verification</h3>
            <p className="text-body-sm text-fg-muted">
              {isComplete
                ? 'Your identity has been verified'
                : isInProgress
                  ? 'Verification in progress'
                  : 'Complete verification to unlock all features'}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-surface-tertiary rounded-lg">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-fg-muted" />
              <span className="text-body-sm font-medium text-fg">BVN Verification</span>
            </div>
            {bvnVerified ? (
              <Badge variant="success">Verified</Badge>
            ) : (
              <Badge variant="secondary">Pending</Badge>
            )}
          </div>
          <div className="flex items-center justify-between p-3 bg-surface-tertiary rounded-lg">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-fg-muted" />
              <span className="text-body-sm font-medium text-fg">NIN Verification</span>
            </div>
            {ninVerified ? (
              <Badge variant="success">Verified</Badge>
            ) : (
              <Badge variant="secondary">Optional</Badge>
            )}
          </div>
          <div className="flex items-center justify-between p-3 bg-surface-tertiary rounded-lg">
            <div className="flex items-center gap-3">
              <Camera className="w-5 h-5 text-fg-muted" />
              <span className="text-body-sm font-medium text-fg">Face Verification</span>
            </div>
            {faceVerified ? (
              <Badge variant="success">Verified</Badge>
            ) : (
              <Badge variant="secondary">Pending</Badge>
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

export default function StudentVerifyPage() {
  const { data: verificationStatus, isLoading, error } = useIdentityVerificationStatus()

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Identity Verification</h1>
          <p className="text-body-md text-fg-muted">Verify your identity to unlock all features</p>
        </div>
        <Card className="border-status-error">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-status-error">
              <AlertCircle className="w-5 h-5" />
              <p className="text-body-sm">{error.message || 'Failed to load verification status'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const status = verificationStatus?.status ?? 'pending'
  const bvnVerified = verificationStatus?.bvnVerified ?? false
  const ninVerified = verificationStatus?.ninVerified ?? false
  const faceVerified = verificationStatus?.faceVerified ?? false
  const isComplete = status === 'completed'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Identity Verification</h1>
          <p className="text-body-md text-fg-muted">
            {isComplete
              ? 'Your identity has been verified and you have access to all features'
              : 'Complete identity verification to unlock advanced features and increase your trust score'}
          </p>
        </div>
        {!isComplete && (
          <Link href="/student/kyc">
            <Button className="flex items-center gap-2">
              Start Verification
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        )}
      </div>

      {/* Status Card */}
      <VerificationStatusCard
        status={status}
        bvnVerified={bvnVerified}
        ninVerified={ninVerified}
        faceVerified={faceVerified}
      />

      {/* Benefits */}
      {!isComplete && (
        <Card>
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
                  <h4 className="font-medium text-fg mb-1">Higher Trust Score</h4>
                  <p className="text-body-sm text-fg-muted">
                    Verified identity increases your trust score by up to 35 points
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-brand" />
                </div>
                <div>
                  <h4 className="font-medium text-fg mb-1">Faster Verification</h4>
                  <p className="text-body-sm text-fg-muted">
                    Pre-verified identity speeds up document verification
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-4 h-4 text-brand" />
                </div>
                <div>
                  <h4 className="font-medium text-fg mb-1">University Acceptance</h4>
                  <p className="text-body-sm text-fg-muted">
                    Many universities require verified identity for applications
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-primary-subtle flex items-center justify-center flex-shrink-0">
                  <ArrowRight className="w-4 h-4 text-brand" />
                </div>
                <div>
                  <h4 className="font-medium text-fg mb-1">Priority Support</h4>
                  <p className="text-body-sm text-fg-muted">
                    Verified users get priority customer support
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* CTA */}
      {!isComplete && (
        <Card className="bg-brand-primary-subtle border-brand-primary/20">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-heading-md font-semibold text-fg mb-1">
                  Ready to verify your identity?
                </h3>
                <p className="text-body-sm text-fg-muted">
                  Complete the verification process in just a few minutes
                </p>
              </div>
              <Link href="/student/kyc">
                <Button size="lg" className="flex items-center gap-2">
                  Start Verification
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

