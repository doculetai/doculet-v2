'use client'

/**
 * ProfileStep Component
 *
 * First onboarding step for collecting basic profile information:
 * - First name and last name
 * - Phone number (optional)
 * - Avatar upload (optional)
 */

import { useState, useCallback, type FormEvent, type ChangeEvent } from 'react'
import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { Card, CardContent } from '@/interface/components/ui/Card'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

export interface ProfileStepProps {
  /** Pre-filled user name if available */
  userName?: string
  /** Pre-filled user email */
  userEmail: string
  /** Called when step is complete */
  onComplete: () => void
  /** Called when user clicks back (optional for first step) */
  onBack?: () => void
}

interface ProfileFormData {
  firstName: string
  lastName: string
  phone: string
}

interface FormErrors {
  firstName?: string
  lastName?: string
  phone?: string
}

// ============================================================================
// ProfileStep Component
// ============================================================================

export function ProfileStep({
  userName,
  userEmail,
  onComplete,
  onBack,
}: ProfileStepProps) {
  // Parse initial name
  const [firstNameDefault, lastNameDefault] = (userName ?? '').split(' ')

  // Form state
  const [formData, setFormData] = useState<ProfileFormData>({
    firstName: firstNameDefault ?? '',
    lastName: lastNameDefault ?? '',
    phone: '',
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)

  // Handle input changes
  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target
      setFormData((prev) => ({ ...prev, [name]: value }))
      // Clear error on change
      if (errors[name as keyof FormErrors]) {
        setErrors((prev) => ({ ...prev, [name]: undefined }))
      }
    },
    [errors]
  )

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
          setAvatarPreview(event.target?.result as string)
        }
        reader.readAsDataURL(file)
      }
    },
    []
  )

  // Validate form
  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {}

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required'
    } else if (formData.firstName.trim().length < 2) {
      newErrors.firstName = 'First name must be at least 2 characters'
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required'
    } else if (formData.lastName.trim().length < 2) {
      newErrors.lastName = 'Last name must be at least 2 characters'
    }

    // Phone is optional, but validate format if provided
    if (formData.phone) {
      const phoneRegex = /^(\+234|0)[789]\d{9}$/
      if (!phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
        newErrors.phone = 'Enter a valid Nigerian phone number'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  // Handle form submission
  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault()

      if (!validateForm()) {
        return
      }

      setIsSubmitting(true)

      try {
        // TODO: Call API to save profile
        // await updateProfile(formData)

        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 500))

        onComplete()
      } catch {
        // Handle error
        setErrors({ firstName: 'Failed to save profile. Please try again.' })
      } finally {
        setIsSubmitting(false)
      }
    },
    [validateForm, onComplete]
  )

  // Get initials for avatar placeholder
  const initials = `${formData.firstName.charAt(0)}${formData.lastName.charAt(0)}`.toUpperCase()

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

        <form onSubmit={handleSubmit} className="space-y-6">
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
            <p className="text-body-xs text-fg-muted">
              Upload a photo (optional)
            </p>
          </div>

          {/* Name fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              error={errors.firstName}
              required
              autoComplete="given-name"
              placeholder="Enter your first name"
            />
            <Input
              label="Last Name"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              error={errors.lastName}
              required
              autoComplete="family-name"
              placeholder="Enter your last name"
            />
          </div>

          {/* Email (read-only) */}
          <Input
            label="Email Address"
            name="email"
            value={userEmail}
            disabled
            description="This is the email you signed up with"
            startIcon={<EmailIcon className="w-4 h-4" />}
          />

          {/* Phone number */}
          <Input
            label="Phone Number"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            error={errors.phone}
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
                className="sm:w-auto"
              >
                Back
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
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
