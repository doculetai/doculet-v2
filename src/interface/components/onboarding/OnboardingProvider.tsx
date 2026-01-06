'use client'

/**
 * OnboardingProvider Component
 *
 * Context provider for managing onboarding wizard state:
 * - Current step tracking
 * - Completed steps persistence
 * - Form data collection
 * - Role-specific step configuration
 * - Skip and navigation functionality
 */

import {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import { createLogger } from '@/lib/logging/client-logger'

// ============================================================================
// Types
// ============================================================================

export type UserRole = 'student' | 'sponsor' | 'university'

export type OnboardingStepId =
  | 'profile'
  | 'kyc_bvn'
  | 'kyc_nin'
  | 'first_document'
  | 'company_info'
  | 'institution_info'
  | 'team_setup'
  | 'complete'

export interface StepConfig {
  id: OnboardingStepId
  title: string
  description: string
  isSkippable: boolean
}

export interface OnboardingFormData {
  // Profile step
  firstName?: string
  lastName?: string
  dateOfBirth?: string
  nationality?: string
  phone?: string
  avatarUrl?: string

  // KYC steps
  bvn?: string
  bvnVerified?: boolean
  nin?: string
  ninVerified?: boolean

  // Document step
  firstDocumentId?: string
  firstDocumentName?: string

  // Company info (sponsors)
  organizationName?: string
  organizationType?: string
  relationshipToStudent?: string

  // Institution info (universities)
  institutionName?: string
  department?: string
}

export interface OnboardingState {
  // State
  currentStep: number
  completedSteps: OnboardingStepId[]
  skipped: boolean
  formData: OnboardingFormData
  isLoading: boolean
  error: string | null

  // Computed
  steps: StepConfig[]
  currentStepConfig: StepConfig | null
  isComplete: boolean
  progressPercent: number
}

export interface OnboardingActions {
  nextStep: () => void
  prevStep: () => void
  goToStep: (stepIndex: number) => void
  completeStep: (stepId: OnboardingStepId, data?: Partial<OnboardingFormData>) => Promise<void>
  skipOnboarding: () => Promise<void>
  updateFormData: (data: Partial<OnboardingFormData>) => void
  resetOnboarding: () => void
}

export interface OnboardingContextValue extends OnboardingState, OnboardingActions {
  userRole: UserRole
  userId: string
}

// ============================================================================
// Step Configurations by Role
// ============================================================================

const STEP_METADATA: Record<OnboardingStepId, Omit<StepConfig, 'id'>> = {
  profile: {
    title: 'Complete Your Profile',
    description: 'Tell us a bit about yourself',
    isSkippable: false,
  },
  kyc_bvn: {
    title: 'Verify Your BVN',
    description: 'Link your Bank Verification Number for identity verification',
    isSkippable: true,
  },
  kyc_nin: {
    title: 'Verify Your NIN',
    description: 'Link your National Identification Number',
    isSkippable: true,
  },
  first_document: {
    title: 'Upload Your First Document',
    description: 'Start building your verified document portfolio',
    isSkippable: true,
  },
  company_info: {
    title: 'Company Information',
    description: 'Tell us about your organization',
    isSkippable: false,
  },
  institution_info: {
    title: 'Institution Details',
    description: 'Set up your university profile',
    isSkippable: false,
  },
  team_setup: {
    title: 'Team Setup',
    description: 'Invite team members to your organization',
    isSkippable: true,
  },
  complete: {
    title: 'All Done!',
    description: 'Your account is set up and ready to go',
    isSkippable: false,
  },
}

const ROLE_STEPS: Record<UserRole, OnboardingStepId[]> = {
  student: ['profile', 'kyc_bvn', 'kyc_nin', 'first_document', 'complete'],
  sponsor: ['profile', 'company_info', 'kyc_bvn', 'complete'],
  university: ['profile', 'institution_info', 'complete'],
}

// ============================================================================
// Context
// ============================================================================

const OnboardingContext = createContext<OnboardingContextValue | null>(null)

// ============================================================================
// Hook
// ============================================================================

export function useOnboarding(): OnboardingContextValue {
  const context = useContext(OnboardingContext)
  if (!context) {
    throw new Error('useOnboarding must be used within an OnboardingProvider')
  }
  return context
}

// ============================================================================
// Provider Props
// ============================================================================

export interface OnboardingProviderProps {
  children: ReactNode
  userId: string
  userRole: UserRole
  initialCompletedSteps?: OnboardingStepId[]
  initialFormData?: Partial<OnboardingFormData>
  onComplete?: () => void
  onSkip?: () => void
}

// ============================================================================
// Provider Component
// ============================================================================

export function OnboardingProvider({
  children,
  userId,
  userRole,
  initialCompletedSteps = [],
  initialFormData = {},
  onComplete,
  onSkip,
}: OnboardingProviderProps) {
  // Create logger with user context
  const logger = useMemo(
    () => createLogger({ userId, userRole, operation: 'OnboardingProvider' }),
    [userId, userRole]
  )

  logger.info('OnboardingProvider initialized', {
    userId,
    userRole,
    initialCompletedSteps,
    initialFormDataKeys: Object.keys(initialFormData),
  })

  // Build step configurations for this role
  const steps = useMemo<StepConfig[]>(() => {
    const stepIds = ROLE_STEPS[userRole]
    const stepConfigs = stepIds.map((id) => ({
      id,
      ...STEP_METADATA[id],
    }))
    logger.debug('Step configurations built', { stepCount: stepConfigs.length, steps: stepIds })
    return stepConfigs
  }, [userRole, logger])

  // State
  const [currentStep, setCurrentStep] = useState(() => {
    // Find the first incomplete step
    const stepIds = ROLE_STEPS[userRole]
    const firstIncompleteIndex = stepIds.findIndex(
      (id) => !initialCompletedSteps.includes(id) && id !== 'complete'
    )
    return firstIncompleteIndex >= 0 ? firstIncompleteIndex : 0
  })
  const [completedSteps, setCompletedSteps] = useState<OnboardingStepId[]>(initialCompletedSteps)
  const [skipped, setSkipped] = useState(false)
  const [formData, setFormData] = useState<OnboardingFormData>(initialFormData)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Computed values
  const currentStepConfig = steps[currentStep] ?? null
  const isComplete = currentStepConfig?.id === 'complete' || completedSteps.includes('complete')
  const progressPercent = useMemo(() => {
    const totalSteps = steps.filter((s) => s.id !== 'complete').length
    const completed = completedSteps.filter((id) => id !== 'complete').length
    return Math.round((completed / totalSteps) * 100)
  }, [steps, completedSteps])

  // Actions
  const nextStep = useCallback(() => {
    setCurrentStep((prev) => {
      const next = Math.min(prev + 1, steps.length - 1)
      logger.debug('Navigating to next step', {
        from: prev,
        to: next,
        stepId: steps[next]?.id,
      })
      return next
    })
  }, [steps.length, steps, logger])

  const prevStep = useCallback(() => {
    setCurrentStep((prev) => {
      const next = Math.max(prev - 1, 0)
      logger.debug('Navigating to previous step', {
        from: prev,
        to: next,
        stepId: steps[next]?.id,
      })
      return next
    })
  }, [steps, logger])

  const goToStep = useCallback(
    (stepIndex: number) => {
      if (stepIndex >= 0 && stepIndex < steps.length) {
        setCurrentStep(stepIndex)
      }
    },
    [steps.length]
  )

  const updateFormData = useCallback((data: Partial<OnboardingFormData>) => {
    logger.debug('Updating form data', { dataKeys: Object.keys(data) })
    setFormData((prev) => ({ ...prev, ...data }))
  }, [logger])

  // Map frontend step IDs to backend step types
  const mapStepToBackend = (stepId: OnboardingStepId): string => {
    const mapping: Record<OnboardingStepId, string> = {
      profile: 'complete_profile',
      kyc_bvn: 'verify_identity',
      kyc_nin: 'verify_identity',
      first_document: 'verify_identity',
      company_info: 'sponsor_data',
      institution_info: 'university_data',
      team_setup: 'sponsor_data',
      complete: 'complete_profile', // Shouldn't be called, but fallback
    }
    return mapping[stepId] || 'complete_profile'
  }

  const completeStep = useCallback(
    async (stepId: OnboardingStepId, data?: Partial<OnboardingFormData>) => {
      const stepLogger = logger.child({ stepId, operation: 'completeStep' })
      stepLogger.info('Starting step completion', {
        stepId,
        hasData: !!data,
        dataKeys: data ? Object.keys(data) : [],
        currentStep,
        completedSteps,
      })

      setIsLoading(true)
      setError(null)

      try {
        // Update form data if provided
        if (data) {
          stepLogger.debug('Updating form data', { dataKeys: Object.keys(data) })
          setFormData((prev) => ({ ...prev, ...data }))
        }

        // Map frontend step to backend step type
        const backendStep = mapStepToBackend(stepId)
        stepLogger.debug('Mapped step to backend', { frontendStep: stepId, backendStep })

        // Persist to database via CORRECT API endpoint
        stepLogger.info('Calling API to persist step', {
          endpoint: '/api/v2/users/me/onboarding',
          method: 'PUT',
          backendStep,
        })

        const startTime = Date.now()
        const response = await fetch('/api/v2/users/me/onboarding', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            step: backendStep,
            data: data || {},
          }),
        })

        const duration = Date.now() - startTime

        if (!response.ok) {
          const errorText = await response.text()
          stepLogger.error('API call failed', new Error(errorText), {
            status: response.status,
            statusText: response.statusText,
            duration,
            responseBody: errorText,
          })
          throw new Error(`Failed to save: ${errorText}`)
        }

        const result = await response.json()
        stepLogger.info('Step completed successfully', {
          duration,
          responseData: result.data,
          completedSteps: result.data?.completedSteps,
        })

        // Update completed steps
        if (!completedSteps.includes(stepId)) {
          stepLogger.debug('Adding step to completed steps', { stepId })
          setCompletedSteps((prev) => [...prev, stepId])
        }

        // Move to next step
        const currentStepId = steps[currentStep]?.id
        if (currentStepId === stepId) {
          stepLogger.debug('Moving to next step', { currentStep, nextStep: currentStep + 1 })
          nextStep()
        }

        // Check if onboarding is complete
        const stepIds = ROLE_STEPS[userRole].filter((id) => id !== 'complete')
        const allCompleted = stepIds.every(
          (id) => completedSteps.includes(id) || id === stepId
        )

        if (allCompleted) {
          stepLogger.info('All steps completed, navigating to completion', {
            totalSteps: stepIds.length,
            completedCount: completedSteps.length + 1,
          })
          // Mark complete step as done
          if (!completedSteps.includes('complete')) {
            setCompletedSteps((prev) => [...prev, 'complete'])
          }
          // Navigate to completion step
          const completeStepIndex = steps.findIndex((s) => s.id === 'complete')
          if (completeStepIndex >= 0) {
            stepLogger.debug('Navigating to completion step', { completeStepIndex })
            setCurrentStep(completeStepIndex)
          } else if (onComplete) {
            stepLogger.info('No completion step found, redirecting immediately')
            onComplete()
          }
        } else {
          stepLogger.debug('Steps remaining', {
            completed: completedSteps.length + 1,
            total: stepIds.length,
            remaining: stepIds.filter((id) => !completedSteps.includes(id) && id !== stepId),
          })
        }
      } catch (err) {
        stepLogger.error('Failed to complete step', err, {
          stepId,
          currentStep,
          completedSteps,
        })
        setError('Failed to save progress. Please try again.')
        // Don't throw - let user continue but show error
      } finally {
        setIsLoading(false)
      }
    },
    [userId, completedSteps, steps, currentStep, nextStep, userRole, onComplete, logger]
  )

  const skipOnboarding = useCallback(async () => {
    const skipLogger = logger.child({ operation: 'skipOnboarding' })
    skipLogger.info('User skipping onboarding', { userId, userRole, currentStep })

    setIsLoading(true)
    setError(null)

    try {
      skipLogger.debug('Calling skip API', { endpoint: '/api/v2/users/me/onboarding/skip' })
      const startTime = Date.now()
      
      // Persist skip status to database via correct API
      const response = await fetch('/api/v2/users/me/onboarding/skip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      const duration = Date.now() - startTime

      if (!response.ok) {
        const errorText = await response.text()
        skipLogger.warn('Skip API call failed but continuing', {
          status: response.status,
          statusText: response.statusText,
          duration,
          errorText,
        })
        // Continue anyway
      } else {
        const result = await response.json()
        skipLogger.info('Onboarding skipped successfully', {
          duration,
          result: result.data,
        })
      }

      setSkipped(true)
      skipLogger.info('Calling onSkip callback')
      onSkip?.()
    } catch (err) {
      skipLogger.error('Failed to skip onboarding', err, {
        userId,
        currentStep,
        completedSteps,
      })
      // Still mark as skipped locally
      setSkipped(true)
      onSkip?.()
    } finally {
      setIsLoading(false)
    }
  }, [userId, onSkip, logger, userRole, currentStep, completedSteps])

  const resetOnboarding = useCallback(() => {
    logger.info('Resetting onboarding state')
    setCurrentStep(0)
    setCompletedSteps([])
    setSkipped(false)
    setFormData({})
    setError(null)
  }, [logger])

  // Effect to sync with server on mount
  useEffect(() => {
    const loadLogger = logger.child({ operation: 'loadProgress' })
    loadLogger.info('Loading onboarding progress from server', {
      userId,
      userRole,
      initialCompletedSteps,
    })

    // Fetch current progress from server on mount
    const loadProgress = async () => {
      const startTime = Date.now()
      try {
        loadLogger.debug('Fetching onboarding status', { endpoint: '/api/v2/users/me/onboarding' })
        const response = await fetch('/api/v2/users/me/onboarding')
        
        if (response.ok) {
          const result = await response.json()
          const duration = Date.now() - startTime
          loadLogger.info('Onboarding status loaded successfully', {
            duration,
            hasData: !!result.data,
            completedSteps: result.data?.completedSteps,
          })

          if (result.data) {
            // Map backend step names to frontend step IDs
            const backendToFrontendMap: Record<string, OnboardingStepId> = {
              'email_verification': 'profile',
              'profile_completion': 'profile',
              'complete_profile': 'profile',
              'phone_verification': 'profile',
              'verify_phone': 'profile',
              'identity_verification': 'kyc_bvn',
              'verify_identity': 'kyc_bvn',
              'student_data': 'first_document',
              'sponsor_data': 'company_info',
              'university_data': 'institution_info',
            }

            const mappedSteps = result.data.completedSteps
              ?.map((step: string) => backendToFrontendMap[step] || step as OnboardingStepId)
              .filter((step: OnboardingStepId) => step !== undefined) || []

            loadLogger.debug('Mapped backend steps to frontend', {
              backendSteps: result.data.completedSteps,
              mappedSteps,
            })

            setCompletedSteps(mappedSteps)

            // Set current step based on completed steps
            const stepIds = ROLE_STEPS[userRole]
            const firstIncompleteIndex = stepIds.findIndex(
              (id) => !mappedSteps.includes(id) && id !== 'complete'
            )
            
            if (firstIncompleteIndex >= 0) {
              loadLogger.info('Setting current step to first incomplete', {
                stepIndex: firstIncompleteIndex,
                stepId: stepIds[firstIncompleteIndex],
              })
              setCurrentStep(firstIncompleteIndex)
            } else if (mappedSteps.length > 0) {
              // All steps complete, go to completion step
              const completeIndex = stepIds.findIndex((id) => id === 'complete')
              if (completeIndex >= 0) {
                loadLogger.info('All steps completed, navigating to completion step', {
                  completeIndex,
                })
                setCurrentStep(completeIndex)
              }
            } else {
              loadLogger.debug('No steps completed, starting from beginning')
            }
          }
        } else {
          const duration = Date.now() - startTime
          const errorText = await response.text().catch(() => 'Unknown error')
          loadLogger.warn('Failed to load onboarding status', {
            status: response.status,
            statusText: response.statusText,
            duration,
            errorText,
          })
        }
      } catch (err) {
        const duration = Date.now() - startTime
        loadLogger.error('Failed to load onboarding progress', err, {
          duration,
        })
        // Continue with initial state
      }
    }

    loadProgress()
  }, [userId, userRole, logger, initialCompletedSteps])

  // Context value
  const value = useMemo<OnboardingContextValue>(
    () => ({
      // Identity
      userId,
      userRole,

      // State
      currentStep,
      completedSteps,
      skipped,
      formData,
      isLoading,
      error,

      // Computed
      steps,
      currentStepConfig,
      isComplete,
      progressPercent,

      // Actions
      nextStep,
      prevStep,
      goToStep,
      completeStep,
      skipOnboarding,
      updateFormData,
      resetOnboarding,
    }),
    [
      userId,
      userRole,
      currentStep,
      completedSteps,
      skipped,
      formData,
      isLoading,
      error,
      steps,
      currentStepConfig,
      isComplete,
      progressPercent,
      nextStep,
      prevStep,
      goToStep,
      completeStep,
      skipOnboarding,
      updateFormData,
      resetOnboarding,
    ]
  )

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  )
}

export default OnboardingProvider
