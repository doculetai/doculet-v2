'use client'

/**
 * Institution Info Step
 *
 * Collects institution information for universities during onboarding.
 */

interface InstitutionInfoStepProps {
  onComplete: () => void
  onBack?: () => void
}

export function InstitutionInfoStep({ onComplete, onBack }: InstitutionInfoStepProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Institution Information</h2>
        <p className="text-sm text-foreground-muted mt-1">
          Tell us about your educational institution
        </p>
      </div>

      <div className="p-4 bg-surface-tertiary rounded-lg text-center text-foreground-muted">
        Institution info form coming soon
      </div>

      <div className="flex justify-between pt-4">
        {onBack && (
          <button
            onClick={onBack}
            className="px-4 py-2 text-foreground-muted hover:text-foreground"
          >
            Back
          </button>
        )}
        <button
          onClick={onComplete}
          className="px-6 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-primary-hover ml-auto"
        >
          Continue
        </button>
      </div>
    </div>
  )
}
