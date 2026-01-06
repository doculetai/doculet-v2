'use client'

/**
 * InstitutionInfoStep Component
 *
 * University institution info form:
 * - Institution name
 * - Accreditation details
 * - Department selection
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

const institutionInfoSchema = z.object({
  institutionName: z
    .string()
    .min(3, 'Institution name must be at least 3 characters')
    .max(150, 'Institution name must be less than 150 characters'),
  accreditationNumber: z
    .string()
    .min(3, 'Accreditation number must be at least 3 characters')
    .max(50, 'Accreditation number must be less than 50 characters')
    .optional()
    .or(z.literal('')),
  department: z.string().min(1, 'Please select a department'),
  institutionType: z.string().min(1, 'Please select institution type'),
})

type InstitutionInfoFormValues = z.infer<typeof institutionInfoSchema>

// ============================================================================
// Types
// ============================================================================

export interface InstitutionInfoStepProps {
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

const INSTITUTION_TYPE_OPTIONS = [
  { value: 'federal_university', label: 'Federal University' },
  { value: 'state_university', label: 'State University' },
  { value: 'private_university', label: 'Private University' },
  { value: 'polytechnic', label: 'Polytechnic' },
  { value: 'college_of_education', label: 'College of Education' },
  { value: 'monotechnic', label: 'Monotechnic' },
  { value: 'vocational', label: 'Vocational Institute' },
  { value: 'other', label: 'Other' },
]

const DEPARTMENT_OPTIONS = [
  { value: 'registrar', label: 'Registrar Office' },
  { value: 'student_affairs', label: 'Student Affairs' },
  { value: 'admissions', label: 'Admissions Office' },
  { value: 'academic_affairs', label: 'Academic Affairs' },
  { value: 'exams_records', label: 'Exams & Records' },
  { value: 'finance', label: 'Bursary / Finance' },
  { value: 'it', label: 'ICT / IT Department' },
  { value: 'other', label: 'Other' },
]

// ============================================================================
// InstitutionInfoStep Component
// ============================================================================

export function InstitutionInfoStep({
  onComplete,
  onBack,
  isLoading,
  formData,
  updateFormData,
}: InstitutionInfoStepProps) {
  // React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<InstitutionInfoFormValues>({
    resolver: zodResolver(institutionInfoSchema),
    defaultValues: {
      institutionName: formData.institutionName ?? '',
      accreditationNumber: '',
      department: formData.department ?? '',
      institutionType: '',
    },
  })

  // Handle form submission
  const onSubmit = async (data: InstitutionInfoFormValues) => {
    const institutionData: Partial<OnboardingFormData> = {
      institutionName: data.institutionName,
      department: data.department,
    }

    updateFormData(institutionData)
    onComplete(institutionData)
  }

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardContent>
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-brand-primary-subtle flex items-center justify-center">
            <AcademicCapIcon className="w-8 h-8 text-brand" />
          </div>
          <h1 className="text-heading-lg text-fg">Institution Details</h1>
          <p className="text-body-md text-fg-muted mt-2 max-w-md mx-auto">
            Set up your institution profile to enable document verification services.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Institution name */}
          <Input
            label="Institution Name"
            {...register('institutionName')}
            error={errors.institutionName?.message}
            required
            placeholder="e.g., University of Lagos"
            startIcon={<AcademicCapIcon className="w-4 h-4" />}
          />

          {/* Institution type */}
          <div className="w-full">
            <label
              htmlFor="institutionType"
              className="block text-label-sm font-medium mb-1.5 text-fg"
            >
              Institution Type <span className="text-error">*</span>
            </label>
            <select
              id="institutionType"
              {...register('institutionType')}
              className={`
                w-full h-10 px-3 text-body-md
                bg-surface text-fg
                border border-border rounded-md
                outline-none
                focus:border-brand focus:ring-2 focus:ring-brand/20
                transition-all duration-150 ease-out
                ${errors.institutionType ? 'border-error focus:border-error focus:ring-error/20' : ''}
              `}
            >
              <option value="">Select institution type</option>
              {INSTITUTION_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.institutionType && (
              <p className="text-body-xs text-error mt-1.5">
                {errors.institutionType.message}
              </p>
            )}
          </div>

          {/* Accreditation number */}
          <Input
            label="NUC Accreditation Number"
            {...register('accreditationNumber')}
            error={errors.accreditationNumber?.message}
            placeholder="NUC/ACC/123 (optional)"
            description="Your National Universities Commission accreditation number"
          />

          {/* Department */}
          <div className="w-full">
            <label
              htmlFor="department"
              className="block text-label-sm font-medium mb-1.5 text-fg"
            >
              Your Department <span className="text-error">*</span>
            </label>
            <select
              id="department"
              {...register('department')}
              className={`
                w-full h-10 px-3 text-body-md
                bg-surface text-fg
                border border-border rounded-md
                outline-none
                focus:border-brand focus:ring-2 focus:ring-brand/20
                transition-all duration-150 ease-out
                ${errors.department ? 'border-error focus:border-error focus:ring-error/20' : ''}
              `}
            >
              <option value="">Select your department</option>
              {DEPARTMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.department && (
              <p className="text-body-xs text-error mt-1.5">
                {errors.department.message}
              </p>
            )}
            <p className="text-body-sm text-fg-muted mt-1.5">
              The department you represent within the institution
            </p>
          </div>

          {/* Info box */}
          <div className="p-4 bg-info/5 border border-info/20 rounded-lg flex gap-3">
            <ShieldCheckIcon className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
            <div className="text-body-sm">
              <p className="font-medium text-fg">Verified Institution Access</p>
              <p className="text-fg-muted mt-1">
                As a verified institution, you&apos;ll be able to issue and verify
                academic documents with blockchain-backed authenticity. Our team
                will verify your institution details before activating full access.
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

function AcademicCapIcon({ className }: { className?: string }) {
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
        d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5"
      />
    </svg>
  )
}

function ShieldCheckIcon({ className }: { className?: string }) {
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
        d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
      />
    </svg>
  )
}

export default InstitutionInfoStep
