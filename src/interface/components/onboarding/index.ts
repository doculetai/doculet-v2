/**
 * Onboarding Components Barrel Export
 *
 * Re-exports all onboarding-related components and types
 * for convenient importing throughout the application.
 */

// Context provider
export {
  OnboardingProvider,
  useOnboarding,
  type UserRole,
  type OnboardingStepId,
  type StepConfig,
  type OnboardingFormData,
  type OnboardingContextValue,
} from './OnboardingProvider'

// Main wizard component and its types
export {
  OnboardingWizard,
  type OnboardingWizardProps,
} from './OnboardingWizard'

// Progress indicator component
export { OnboardingProgress } from './OnboardingProgress'

// Step components
export { ProfileStep } from './steps/ProfileStep'
export { KYCBVNStep } from './steps/KYCBVNStep'
export { KYCNINStep } from './steps/KYCNINStep'
export { FirstDocumentStep } from './steps/FirstDocumentStep'
export { CompanyInfoStep } from './steps/CompanyInfoStep'
export { InstitutionInfoStep } from './steps/InstitutionInfoStep'
export { CompletionStep } from './steps/CompletionStep'

// Modal components
export { SkipOnboardingModal, type SkipOnboardingModalProps } from './SkipOnboardingModal'
