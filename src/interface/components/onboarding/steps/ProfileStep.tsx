'use client'

/**
 * ProfileStep Component
 *
 * Basic profile info form using React Hook Form + Zod:
 * - First name and last name
 * - Phone number (optional)
 * - Avatar upload (optional)
 */

import { useCallback, useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { Card, CardContent } from '@/interface/components/ui/Card'
import { cn } from '@/lib/utils'
import type { OnboardingFormData } from '../OnboardingProvider'

// ============================================================================
// Validation Schema
// ============================================================================

const profileSchema = z.object({
  firstName: z
    .string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must be less than 50 characters'),
  lastName: z
    .string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must be less than 50 characters'),
  phone: z
    .string()
    .regex(/^(\+234|0)?[789]\d{9}$/, 'Enter a valid Nigerian phone number')
    .optional()
    .or(z.literal('')),
})

type ProfileFormValues = z.infer<typeof profileSchema>

// ============================================================================
// Types
// ============================================================================

export interface ProfileStepProps {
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
  /** Pre-filled user name */
  userName?: string
  /** Pre-filled user email */
  userEmail?: string
}

// ============================================================================
// ProfileStep Component
// ============================================================================

export function ProfileStep({
  onComplete,
  onBack,
  isLoading,
  formData,
  updateFormData,
  userName,
  userEmail,
}: ProfileStepProps) {
  // Parse initial name from userName prop or existing formData
  const [firstNameDefault, lastNameDefault] = (userName ?? '').split(' ')

  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    formData.avatarUrl ?? null
  )

  // React Hook Form setup
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: formData.firstName ?? firstNameDefault ?? '',
      lastName: formData.lastName ?? lastNameDefault ?? '',
      phone: formData.phone ?? '',
    },
  })

  // Handle avatar upload
  const handleAvatarChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
          return
        }
        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          return
        }
        // Create preview
        const reader = new FileReader()
        reader.onload = (event) => {
          const url = event.target?.result as string
          setAvatarPreview(url)
          updateFormData({ avatarUrl: url })
        }
        reader.readAsDataURL(file)
      }
    },
    [updateFormData]
  )

  // Handle form submission
  const onSubmit = async (data: ProfileFormValues) => {
    const profileData: Partial<OnboardingFormData> = {
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone || undefined,
      avatarUrl: avatarPreview ?? undefined,
    }

    updateFormData(profileData)
    onComplete(profileData)
  }

  // Get initials for avatar placeholder
  const firstName = formData.firstName ?? firstNameDefault ?? ''
  const lastName = formData.lastName ?? lastNameDefault ?? ''
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'U'

  return (
    <Card padding="lg" className="max-w-2xl mx-auto">
      <CardContent>
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-heading-lg text-fg">Complete Your Profile</h1>
          <p className="text-body-md text-fg-muted mt-2">
            Let&apos;s personalize your Doculet experience
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Avatar upload */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div
                className={cn(
                  'w-24 h-24 rounded-full flex items-center justify-center',
                  'text-heading-lg font-semibold',
                  'transition-all duration-200',
                  avatarPreview
                    ? 'bg-cover bg-center'
                    : 'bg-brand-primary-subtle text-brand'
                )}
                style={
                  avatarPreview
                    ? { backgroundImage: `url(${avatarPreview})` }
                    : undefined
                }
              >
                {!avatarPreview && initials}
              </div>

              {/* Upload button */}
              <label
                htmlFor="avatar-upload"
                className={cn(
                  'absolute -bottom-1 -right-1',
                  'w-8 h-8 rounded-full',
                  'bg-surface border-2 border-surface-cream',
                  'flex items-center justify-center',
                  'cursor-pointer shadow-md',
                  'hover:bg-surface-hover transition-colors'
                )}
              >
                <CameraIcon className="w-4 h-4 text-fg-muted" />
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="sr-only"
                  aria-label="Upload profile photo"
                />
              </label>
            </div>
            <p className="text-body-xs text-fg-muted">Upload a photo (optional)</p>
          </div>

          {/* Name fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              {...register('firstName')}
              error={errors.firstName?.message}
              required
              autoComplete="given-name"
              placeholder="Enter your first name"
            />
            <Input
              label="Last Name"
              {...register('lastName')}
              error={errors.lastName?.message}
              required
              autoComplete="family-name"
              placeholder="Enter your last name"
            />
          </div>

          {/* Email (read-only) */}
          {userEmail && (
            <Input
              label="Email Address"
              name="email"
              value={userEmail}
              disabled
              description="This is the email you signed up with"
              startIcon={<EmailIcon className="w-4 h-4" />}
            />
          )}

          {/* Phone number */}
          <Input
            label="Phone Number"
            type="tel"
            {...register('phone')}
            error={errors.phone?.message}
            autoComplete="tel"
            placeholder="+234 XXX XXX XXXX"
            description="Optional - used for account recovery and notifications"
            startIcon={<PhoneIcon className="w-4 h-4" />}
          />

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

function CameraIcon({ className }: { className?: string }) {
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
        d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"
      />
    </svg>
  )
}

function EmailIcon({ className }: { className?: string }) {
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
        d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
      />
    </svg>
  )
}

function PhoneIcon({ className }: { className?: string }) {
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
        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
      />
    </svg>
  )
}

export default ProfileStep
