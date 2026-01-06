'use client'

/**
 * Onboarding Page Client Component
 *
 * Handles client-side navigation and state management
 */

import { useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  OnboardingProvider,
  type UserRole,
  type OnboardingStepId,
  type OnboardingFormData,
} from '@/interface/components/onboarding'
import { createLogger } from '@/lib/logging/client-logger'

// Lazy load OnboardingWizard
const OnboardingWizard = dynamic(
  () => import('@/interface/components/onboarding/OnboardingWizard').then((mod) => ({ default: mod.OnboardingWizard })),
  {
    loading: () => (
      <div className="w-full max-w-4xl mx-auto">
        <div className="mb-8 h-4 bg-surface-raised rounded animate-pulse" />
        <div className="min-h-[400px] bg-surface rounded-xl border border-border-light p-8">
          <div className="space-y-4">
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-4 w-full bg-surface-raised rounded animate-pulse" />
            <div className="h-4 w-3/4 bg-surface-raised rounded animate-pulse" />
          </div>
        </div>
      </div>
    ),
    ssr: false,
  }
)

interface OnboardingPageClientProps {
  userId: string
  userRole: UserRole
  userName: string
  userEmail: string
  completedSteps: string[]
  initialFormData: Partial<OnboardingFormData>
}

export default function OnboardingPageClient({
  userId,
  userRole,
  userName,
  userEmail,
  completedSteps,
  initialFormData,
}: OnboardingPageClientProps) {
  const router = useRouter()
  const logger = createLogger({ userId, userRole, operation: 'OnboardingPageClient' })

  useEffect(() => {
    logger.info('OnboardingPageClient mounted', {
      userId,
      userRole,
      userName,
      userEmail,
      completedStepsCount: completedSteps.length,
      completedSteps,
      initialFormDataKeys: Object.keys(initialFormData),
    })
  }, [logger, userId, userRole, userName, userEmail, completedSteps, initialFormData])

  // Handle completion - redirect to role-specific dashboard
  const handleComplete = useCallback(() => {
    logger.info('Onboarding completed, redirecting to dashboard', {
      userRole,
      dashboardPath: `/${userRole}`,
    })
    router.push(`/${userRole}`)
    router.refresh()
  }, [router, userRole, logger])

  // Handle skip - redirect to dashboard
  const handleSkip = useCallback(() => {
    logger.info('Onboarding skipped, redirecting to dashboard', {
      userRole,
      dashboardPath: `/${userRole}`,
    })
    router.push(`/${userRole}`)
    router.refresh()
  }, [router, userRole, logger])

  return (
    <OnboardingProvider
      userId={userId}
      userRole={userRole}
      initialCompletedSteps={completedSteps as OnboardingStepId[]}
      initialFormData={initialFormData}
      onComplete={handleComplete}
      onSkip={handleSkip}
    >
      <div className="min-h-screen bg-surface py-8 px-4">
        <OnboardingWizard
          userName={userName}
          userEmail={userEmail}
          onComplete={handleComplete}
        />
      </div>
    </OnboardingProvider>
  )
}

