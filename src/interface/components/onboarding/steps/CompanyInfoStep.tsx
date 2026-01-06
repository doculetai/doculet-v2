'use client'

/**
 * CompanyInfoStep Component
 *
 * Sponsor company information form:
 * - Company name
 * - Registration number
 * - Industry selection
 * - Relationship to student
 */

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { Card, CardContent } from '@/interface/components/ui/Card'
import type { OnboardingFormData } from '../OnboardingProvider'

// ============================================================================
// Validation Schema
// ============================================================================

const companyInfoSchema = z.object({
  organizationName: z
    .string()
    .min(2, 'Company name must be at least 2 characters')
    .max(100, 'Company name must be less than 100 characters'),
  registrationNumber: z
    .string()
    .min(5, 'Registration number must be at least 5 characters')
    .max(20, 'Registration number must be less than 20 characters')
    .optional()
    .or(z.literal('')),
  organizationType: z.string().min(1, 'Please select an industry'),
  relationshipToStudent: z.string().min(1, 'Please select your relationship'),
})

type CompanyInfoFormValues = z.infer<typeof companyInfoSchema>

// ============================================================================
// Types
// ============================================================================

export interface CompanyInfoStepProps {
  /** Called when step is complete */
  onComplete: (data?: Partial<OnboardingFormData>) => void
  /** Called when user clicks back */
  onBack?: () => void
  /** Loading state */
  isLoading?: boolean
  /** Current form data */
  formData: OnboardingFormData
  /** Update form data */
  updateFormData: (data: Partial<OnboardingFormData>) => void
}

// ============================================================================
// Constants
// ============================================================================

const INDUSTRY_OPTIONS = [
  { value: 'banking', label: 'Banking & Financial Services' },
  { value: 'oil_gas', label: 'Oil & Gas' },
  { value: 'technology', label: 'Technology' },
  { value: 'telecommunications', label: 'Telecommunications' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'education', label: 'Education' },
  { value: 'government', label: 'Government' },
  { value: 'ngo', label: 'NGO / Non-Profit' },
  { value: 'other', label: 'Other' },
]

const RELATIONSHIP_OPTIONS = [
  { value: 'employer', label: 'Employer' },
  { value: 'scholarship_provider', label: 'Scholarship Provider' },
  { value: 'family_business', label: 'Family Business' },
  { value: 'corporate_sponsor', label: 'Corporate Sponsor' },
  { value: 'other', label: 'Other' },
]

// ============================================================================
// CompanyInfoStep Component
// ============================================================================

export function CompanyInfoStep({
  onComplete,
  onBack,
  isLoading,
  formData,
  updateFormData,
}: CompanyInfoStepProps) {
  // React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CompanyInfoFormValues>({
    resolver: zodResolver(companyInfoSchema),
    defaultValues: {
      organizationName: formData.organizationName ?? '',
      registrationNumber: '',
      organizationType: formData.organizationType ?? '',
      relationshipToStudent: formData.relationshipToStudent ?? '',
    },
  })

  // Handle form submission
  const onSubmit = async (data: CompanyInfoFormValues) => {
    const companyData: Partial<OnboardingFormData> = {
      organizationName: data.organizationName,
      organizationType: data.organizationType,
      relationshipToStudent: data.relationshipToStudent,
    }

    updateFormData(companyData)
    onComplete(companyData)
  }

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardContent>
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-brand-primary-subtle flex items-center justify-center">
            <BuildingIcon className="w-8 h-8 text-brand" />
          </div>
          <h1 className="text-heading-lg text-fg">Company Information</h1>
          <p className="text-body-md text-fg-muted mt-2 max-w-md mx-auto">
            Tell us about your organization to help us personalize your experience.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Company name */}
          <Input
            label="Company Name"
            {...register('organizationName')}
            error={errors.organizationName?.message}
            required
            placeholder="Enter your company name"
            startIcon={<BuildingIcon className="w-4 h-4" />}
          />

          {/* Registration number */}
          <Input
            label="CAC Registration Number"
            {...register('registrationNumber')}
            error={errors.registrationNumber?.message}
            placeholder="RC 123456 (optional)"
            description="Your Corporate Affairs Commission registration number"
          />

          {/* Industry */}
          <div className="w-full">
            <label
              htmlFor="organizationType"
              className="block text-label-sm font-medium mb-1.5 text-fg"
            >
              Industry <span className="text-error">*</span>
            </label>
            <select
              id="organizationType"
              {...register('organizationType')}
              className={`
                w-full h-10 px-3 text-body-md
                bg-surface text-fg
                border border-border rounded-md
                outline-none
                focus:border-brand focus:ring-2 focus:ring-brand/20
                transition-all duration-150 ease-out
                ${errors.organizationType ? 'border-error focus:border-error focus:ring-error/20' : ''}
              `}
            >
              <option value="">Select your industry</option>
              {INDUSTRY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.organizationType && (
              <p className="text-body-xs text-error mt-1.5">
                {errors.organizationType.message}
              </p>
            )}
          </div>

          {/* Relationship to student */}
          <div className="w-full">
            <label
              htmlFor="relationshipToStudent"
              className="block text-label-sm font-medium mb-1.5 text-fg"
            >
              Relationship to Students <span className="text-error">*</span>
            </label>
            <select
              id="relationshipToStudent"
              {...register('relationshipToStudent')}
              className={`
                w-full h-10 px-3 text-body-md
                bg-surface text-fg
                border border-border rounded-md
                outline-none
                focus:border-brand focus:ring-2 focus:ring-brand/20
                transition-all duration-150 ease-out
                ${errors.relationshipToStudent ? 'border-error focus:border-error focus:ring-error/20' : ''}
              `}
            >
              <option value="">Select your relationship</option>
              {RELATIONSHIP_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.relationshipToStudent && (
              <p className="text-body-xs text-error mt-1.5">
                {errors.relationshipToStudent.message}
              </p>
            )}
            <p className="text-body-sm text-fg-muted mt-1.5">
              How does your organization typically support students?
            </p>
          </div>

          {/* Info box */}
          <div className="p-4 bg-info/5 border border-info/20 rounded-lg flex gap-3">
            <InfoIcon className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
            <div className="text-body-sm">
              <p className="font-medium text-fg">Why we need this information</p>
              <p className="text-fg-muted mt-1">
                This helps us verify your organization and provide relevant features
                for sponsor accounts, such as document verification workflows and
                student management tools.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
            {onBack && (
              <Button
                type="button"
                variant="ghost"
                onClick={onBack}
                disabled={isLoading || isSubmitting}
                className="sm:w-auto"
              >
                Back
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              loading={isLoading || isSubmitting}
              loadingText="Saving..."
              className="flex-1 sm:flex-none sm:ml-auto"
            >
              Continue
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Icons
// ============================================================================

function BuildingIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"
      />
    </svg>
  )
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
      />
    </svg>
  )
}

export default CompanyInfoStep
