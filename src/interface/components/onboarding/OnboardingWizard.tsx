'use client'

/**
 * OnboardingWizard Component
 *
 * Main container for the onboarding flow that:
 * - Renders OnboardingProgress at top
 * - Dynamically renders step content based on currentStep
 * - Provides navigation buttons (Back, Continue, Skip)
 * - Role-aware step sequence
 * - Integrates with OnboardingProvider context
 */

import { useState, useEffect } from 'react'
import { OnboardingProgress } from './OnboardingProgress'
import { useOnboarding } from './OnboardingProvider'
import { SkipOnboardingModal } from './SkipOnboardingModal'
import { ProfileStep } from './steps/ProfileStep'
import { KYCBVNStep } from './steps/KYCBVNStep'
import { KYCNINStep } from './steps/KYCNINStep'
import { FirstDocumentStep } from './steps/FirstDocumentStep'
import { CompanyInfoStep } from './steps/CompanyInfoStep'
import { InstitutionInfoStep } from './steps/InstitutionInfoStep'
import { CompletionStep } from './steps/CompletionStep'
import { Button } from '@/interface/components/ui/Button'
import { cn } from '@/lib/utils'
import { createLogger } from '@/lib/logging/client-logger'

// ============================================================================
// Types
// ============================================================================

export interface OnboardingWizardProps {
  /** User's display name for personalization */
  userName?: string
  /** User's email address */
  userEmail?: string
  /** Callback when onboarding is complete */
  onComplete?: () => void
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// OnboardingWizard Component
// ============================================================================

export function OnboardingWizard({
  userName,
  userEmail,
  onComplete,
  className,
}: OnboardingWizardProps) {
  const {
    steps,
    currentStep,
    currentStepConfig,
    completedSteps,
    isLoading,
    userRole,
    userId,
    prevStep,
    completeStep,
    skipOnboarding,
    formData,
    updateFormData,
  } = useOnboarding()

  const logger = createLogger({ userId, userRole, operation: 'OnboardingWizard' })
  const [showSkipModal, setShowSkipModal] = useState(false)

  // Check if we're on the completion step
  const isComplete = currentStepConfig?.id === 'complete'

  useEffect(() => {
    logger.info('OnboardingWizard rendered', {
      currentStep,
      currentStepId: currentStepConfig?.id,
      stepTitle: currentStepConfig?.title,
      completedStepsCount: completedSteps.length,
      completedSteps,
      totalSteps: steps.length,
      isComplete,
      isLoading,
    })
  }, [currentStep, currentStepConfig, completedSteps, steps, isComplete, isLoading, logger])

  // Handle step completion
  const handleStepComplete = async (data?: Record<string, unknown>) => {
    if (currentStepConfig) {
      logger.info('Step completion triggered', {
        stepId: currentStepConfig.id,
        stepTitle: currentStepConfig.title,
        hasData: !!data,
        dataKeys: data ? Object.keys(data) : [],
      })
      await completeStep(currentStepConfig.id, data)
      if (isComplete && onComplete) {
        logger.info('Onboarding complete, calling onComplete callback')
        onComplete()
      }
    } else {
      logger.warn('handleStepComplete called but no currentStepConfig', {
        currentStep,
        stepsCount: steps.length,
      })
    }
  }

  // Handle skip confirmation
  const handleSkipConfirm = async () => {
    logger.info('Skip confirmation received')
    await skipOnboarding()
    setShowSkipModal(false)
    logger.info('Calling onComplete after skip')
    onComplete?.()
  }

  // Render the current step component
  const renderStepContent = () => {
    if (!currentStepConfig) return null

    const commonProps = {
      onComplete: handleStepComplete,
      onBack: currentStep > 0 ? prevStep : undefined,
      isLoading,
      formData,
      updateFormData,
    }

    switch (currentStepConfig.id) {
      case 'profile':
        return (
          <ProfileStep
            {...commonProps}
            userName={userName}
            userEmail={userEmail}
          />
        )
      case 'kyc_bvn':
        return (
          <KYCBVNStep
            {...commonProps}
            onSkip={() => handleStepComplete({ bvnVerified: false })}
          />
        )
      case 'kyc_nin':
        return (
          <KYCNINStep
            {...commonProps}
            onSkip={() => handleStepComplete({ ninVerified: false })}
          />
        )
      case 'first_document':
        return (
          <FirstDocumentStep
            {...commonProps}
            onSkip={() => handleStepComplete()}
          />
        )
      case 'company_info':
        return <CompanyInfoStep {...commonProps} />
      case 'institution_info':
        return <InstitutionInfoStep {...commonProps} />
      case 'complete':
        return (
          <CompletionStep
            userRole={userRole}
            userName={userName}
            completedSteps={completedSteps}
            steps={steps}
            onGoToDashboard={() => {
              // Call onComplete which will redirect
              onComplete?.()
            }}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className={cn('w-full max-w-4xl mx-auto', className)}>
      {/* Progress indicator - hide on completion */}
      {!isComplete && (
        <div className="mb-8">
          <OnboardingProgress
            steps={steps}
            currentStep={currentStep}
            completedSteps={completedSteps}
          />
        </div>
      )}

      {/* Step content area */}
      <div className="animate-fade-up">
        {renderStepContent()}
      </div>

      {/* Skip button - hide on completion and non-skippable steps */}
      {!isComplete && currentStepConfig?.isSkippable && (
        <div className="flex justify-center pt-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSkipModal(true)}
            className="text-fg-muted hover:text-fg"
          >
            Skip for now
          </Button>
        </div>
      )}

      {/* Skip entire onboarding link */}
      {!isComplete && (
        <div className="flex justify-center pt-4 pb-8">
          <button
            type="button"
            onClick={() => setShowSkipModal(true)}
            className="text-body-sm text-fg-muted hover:text-fg underline-offset-4 hover:underline transition-colors"
          >
            Skip onboarding and go to dashboard
          </button>
        </div>
      )}

      {/* Skip confirmation modal */}
      <SkipOnboardingModal
        open={showSkipModal}
        onClose={() => setShowSkipModal(false)}
        onConfirm={handleSkipConfirm}
        onRemindLater={() => {
          setShowSkipModal(false)
          // Could set a reminder in local storage or database
        }}
      />
    </div>
  )
}

// ============================================================================
// Re-export types for convenience
// ============================================================================

export type { UserRole, OnboardingStepId, StepConfig } from './OnboardingProvider'

export default OnboardingWizard
