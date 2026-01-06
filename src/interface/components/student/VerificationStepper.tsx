'use client'

/**
 * VerificationStepper Component
 *
 * Visual progress stepper showing verification stages.
 * Compact and expanded variants for different contexts.
 */

// React imports removed - not currently needed

// ============================================================================
// Types
// ============================================================================

export type VerificationStage =
  | 'submitted'
  | 'document_check'
  | 'ai_analysis'
  | 'manual_review'
  | 'completed'

export type StageStatus = 'pending' | 'in_progress' | 'completed' | 'failed'

export interface VerificationStep {
  stage: VerificationStage
  status: StageStatus
  label: string
  description?: string
  completedAt?: Date
  failedReason?: string
}

export interface VerificationStepperProps {
  steps: VerificationStep[]
  currentStage: VerificationStage
  variant?: 'compact' | 'expanded'
  className?: string
}

// ============================================================================
// Default Steps Configuration
// ============================================================================

export const defaultVerificationSteps: Omit<VerificationStep, 'status'>[] = [
  {
    stage: 'submitted',
    label: 'Submitted',
    description: 'Document received and queued',
  },
  {
    stage: 'document_check',
    label: 'Document Check',
    description: 'Validating document format and quality',
  },
  {
    stage: 'ai_analysis',
    label: 'AI Analysis',
    description: 'Extracting and verifying information',
  },
  {
    stage: 'manual_review',
    label: 'Manual Review',
    description: 'Expert verification if needed',
  },
  {
    stage: 'completed',
    label: 'Completed',
    description: 'Verification finalized',
  },
]

// ============================================================================
// VerificationStepper Component
// ============================================================================

export function VerificationStepper({
  steps,
  currentStage,
  variant = 'expanded',
  className = '',
}: VerificationStepperProps) {
  if (variant === 'compact') {
    return <CompactStepper steps={steps} currentStage={currentStage} className={className} />
  }

  return <ExpandedStepper steps={steps} currentStage={currentStage} className={className} />
}

// ============================================================================
// Compact Variant
// ============================================================================

function CompactStepper({
  steps,
  currentStage,
  className,
}: {
  steps: VerificationStep[]
  currentStage: VerificationStage
  className?: string
}) {
  const currentIndex = steps.findIndex((s) => s.stage === currentStage)
  const completedCount = steps.filter((s) => s.status === 'completed').length
  const progress = (completedCount / steps.length) * 100

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Progress bar */}
      <div className="relative h-2 bg-surface-tertiary rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-brand to-brand-gold rounded-full transition-all duration-500 ease-smooth"
          style={{ width: `${progress}%` }}
        />
        {/* Animated pulse at current position */}
        {progress < 100 && (
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-brand rounded-full animate-pulse"
            style={{ left: `calc(${progress}% - 6px)` }}
          />
        )}
      </div>

      {/* Current step label */}
      <div className="flex items-center justify-between text-body-sm">
        <span className="text-fg-muted">
          Step {currentIndex + 1} of {steps.length}
        </span>
        <span className="text-fg font-medium">
          {steps[currentIndex]?.label ?? 'Processing'}
        </span>
      </div>
    </div>
  )
}

// ============================================================================
// Expanded Variant
// ============================================================================

function ExpandedStepper({
  steps,
  currentStage,
  className,
}: {
  steps: VerificationStep[]
  currentStage: VerificationStage
  className?: string
}) {
  return (
    <div className={`relative ${className}`}>
      {/* Connection line */}
      <div
        className="absolute left-4 top-8 bottom-8 w-0.5 bg-border-light"
        aria-hidden="true"
      />

      {/* Steps */}
      <ol className="relative space-y-6">
        {steps.map((step, index) => {
          const isCurrent = step.stage === currentStage
          const isPast = step.status === 'completed'
          const isFailed = step.status === 'failed'

          return (
            <li
              key={step.stage}
              className={`
                relative flex gap-4
                ${index === 0 ? '' : ''}
              `}
            >
              {/* Step indicator */}
              <div className="relative z-10 flex-shrink-0">
                <StepIndicator
                  status={step.status}
                  isCurrent={isCurrent}
                  stepNumber={index + 1}
                />
              </div>

              {/* Step content */}
              <div className={`flex-1 min-w-0 pb-2 ${isCurrent ? '' : 'opacity-70'}`}>
                <div className="flex items-center gap-2">
                  <h4
                    className={`
                      text-label-md font-medium
                      ${isCurrent ? 'text-brand' : isPast ? 'text-success' : isFailed ? 'text-error' : 'text-fg-muted'}
                    `}
                  >
                    {step.label}
                  </h4>
                  {isCurrent && (
                    <span className="flex items-center gap-1 px-2 py-0.5 bg-brand-primary-subtle text-brand text-label-xs rounded-full">
                      <span className="w-1.5 h-1.5 bg-brand rounded-full animate-pulse" />
                      In Progress
                    </span>
                  )}
                  {isPast && (
                    <CheckCircleIcon className="w-4 h-4 text-success" />
                  )}
                  {isFailed && (
                    <XCircleIcon className="w-4 h-4 text-error" />
                  )}
                </div>

                {step.description && (
                  <p className="text-body-sm text-fg-muted mt-0.5">
                    {step.description}
                  </p>
                )}

                {step.completedAt && isPast && (
                  <p className="text-body-xs text-fg-placeholder mt-1">
                    Completed {formatTime(step.completedAt)}
                  </p>
                )}

                {step.failedReason && isFailed && (
                  <p className="text-body-sm text-error mt-1">
                    {step.failedReason}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ============================================================================
// Step Indicator
// ============================================================================

function StepIndicator({
  status,
  isCurrent,
  stepNumber,
}: {
  status: StageStatus
  isCurrent: boolean
  stepNumber: number
}) {
  if (status === 'completed') {
    return (
      <div className="w-8 h-8 rounded-full bg-success flex items-center justify-center">
        <CheckIcon className="w-4 h-4 text-white" />
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div className="w-8 h-8 rounded-full bg-error flex items-center justify-center">
        <XIcon className="w-4 h-4 text-white" />
      </div>
    )
  }

  if (isCurrent || status === 'in_progress') {
    return (
      <div className="relative w-8 h-8">
        {/* Pulsing ring */}
        <div className="absolute inset-0 rounded-full bg-brand/20 animate-ping" />
        {/* Solid circle */}
        <div className="absolute inset-0 rounded-full bg-brand flex items-center justify-center">
          <span className="text-label-xs text-white font-medium">{stepNumber}</span>
        </div>
      </div>
    )
  }

  // Pending
  return (
    <div className="w-8 h-8 rounded-full bg-surface-tertiary border-2 border-border-light flex items-center justify-center">
      <span className="text-label-xs text-fg-muted font-medium">{stepNumber}</span>
    </div>
  )
}

// ============================================================================
// Helpers
// ============================================================================

function formatTime(date: Date): string {
  return date.toLocaleString('en-NG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ============================================================================
// Icons
// ============================================================================

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
    </svg>
  )
}

function XCircleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
    </svg>
  )
}

export default VerificationStepper
