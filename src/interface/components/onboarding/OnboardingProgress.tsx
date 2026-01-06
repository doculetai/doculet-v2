'use client'

/**
 * OnboardingProgress Component
 *
 * Visual progress indicator showing:
 * - All steps in the flow
 * - Current step highlighted
 * - Completed steps with checkmarks
 * - Upcoming steps dimmed
 */

import { cn } from '@/lib/utils'
import type { StepConfig, OnboardingStepId } from './OnboardingWizard'

// ============================================================================
// Types
// ============================================================================

export interface OnboardingProgressProps {
  /** All steps in the flow */
  steps: StepConfig[]
  /** Current step index (0-based) */
  currentStep: number
  /** List of completed step IDs */
  completedSteps: OnboardingStepId[]
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// OnboardingProgress Component
// ============================================================================

export function OnboardingProgress({
  steps,
  currentStep,
  completedSteps,
  className,
}: OnboardingProgressProps) {
  // Calculate progress percentage
  const progressPercent = Math.round((completedSteps.length / steps.length) * 100)

  return (
    <div className={cn('space-y-4', className)}>
      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-body-sm">
          <span className="text-fg-muted">
            Step {currentStep + 1} of {steps.length}
          </span>
          <span className="text-fg font-medium">{progressPercent}% complete</span>
        </div>
        <div className="h-2 bg-surface-tertiary rounded-full overflow-hidden">
          <div
            className="h-full bg-brand rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Onboarding progress: ${progressPercent}% complete`}
          />
        </div>
      </div>

      {/* Step indicators */}
      <nav aria-label="Onboarding steps" className="hidden sm:block">
        <ol className="flex items-center gap-2">
          {steps.map((step, index) => {
            const isCompleted = completedSteps.includes(step.id)
            const isCurrent = index === currentStep
            const isPending = !isCompleted && !isCurrent

            return (
              <li key={step.id} className="flex-1">
                <div
                  className={cn(
                    'flex flex-col items-center gap-2 p-2 rounded-lg transition-colors',
                    isCurrent && 'bg-brand-primary-subtle',
                    isPending && 'opacity-50'
                  )}
                >
                  {/* Step number/check */}
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-label-sm font-medium transition-all',
                      isCompleted && 'bg-success text-white',
                      isCurrent && 'bg-brand text-white ring-4 ring-brand/20',
                      isPending && 'bg-surface-tertiary text-fg-muted border border-border'
                    )}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    {isCompleted ? (
                      <CheckIcon className="w-4 h-4" />
                    ) : (
                      index + 1
                    )}
                  </div>

                  {/* Step title */}
                  <span
                    className={cn(
                      'text-label-xs text-center line-clamp-2',
                      isCurrent && 'text-brand font-medium',
                      isCompleted && 'text-fg',
                      isPending && 'text-fg-muted'
                    )}
                  >
                    {step.title}
                  </span>
                </div>

                {/* Connector line (hidden for last item) */}
                {index < steps.length - 1 && (
                  <div className="hidden" aria-hidden="true" />
                )}
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Mobile: Current step title */}
      <div className="sm:hidden">
        <h2 className="text-heading-md text-fg">
          {steps[currentStep]?.title}
        </h2>
        <p className="text-body-sm text-fg-muted mt-1">
          {steps[currentStep]?.description}
        </p>
      </div>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 12.75l6 6 9-13.5"
      />
    </svg>
  )
}

export default OnboardingProgress
