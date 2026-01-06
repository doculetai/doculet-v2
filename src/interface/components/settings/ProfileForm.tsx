'use client'

/**
 * Profile Form Component
 *
 * Form for editing user profile information.
 * Supports different field configurations based on user role.
 */

import { useState, type FormEvent } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { Input } from '@/interface/components/ui/Input'
import { SettingsSection, SettingsField } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export interface ProfileData {
  firstName: string
  lastName: string
  email: string
  phone: string
  bio?: string
  organization?: string
  position?: string
  website?: string
  location?: string
}

export interface ProfileFormProps {
  /** Initial profile data */
  initialData: ProfileData
  /** Role-specific fields to show */
  role: 'student' | 'sponsor' | 'university'
  /** Save callback */
  onSave?: (data: ProfileData) => Promise<void>
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Avatar Upload Component
// ============================================================================

function AvatarUpload({
  initials,
  onUpload
}: {
  initials: string
  onUpload?: (file: File) => void
}) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && onUpload) {
      onUpload(file)
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="w-20 h-20 rounded-full bg-brand-primary-subtle flex items-center justify-center text-2xl font-semibold text-brand">
        {initials}
      </div>
      <div className="space-y-2">
        <label
          htmlFor="avatar-upload"
          className="inline-flex items-center px-3 py-1.5 rounded-md border border-border text-label-sm font-medium text-fg cursor-pointer hover:bg-surface-hover transition-colors"
        >
          Change photo
          <input
            id="avatar-upload"
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileChange}
            aria-label="Upload new profile photo"
          />
        </label>
        <p className="text-label-xs text-fg-muted">JPG, PNG, or GIF. Max 2MB.</p>
      </div>
    </div>
  )
}

// ============================================================================
// Profile Form Component
// ============================================================================

export function ProfileForm({
  initialData,
  role,
  onSave,
  className,
}: ProfileFormProps) {
  const [formData, setFormData] = useState<ProfileData>(initialData)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleChange = (field: keyof ProfileData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setError(null)
    setSuccess(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(false)

    try {
      if (onSave) {
        await onSave(formData)
      }
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile')
    } finally {
      setIsLoading(false)
    }
  }

  const getInitials = () => {
    return `${formData.firstName?.[0] ?? ''}${formData.lastName?.[0] ?? ''}`.toUpperCase()
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      <SettingsSection
        title="Profile Information"
        description="Update your personal details and public profile."
        footer={
          <div className="flex items-center justify-between">
            <div>
              {error && (
                <p className="text-body-xs text-error">{error}</p>
              )}
              {success && (
                <p className="text-body-xs text-success">Profile saved successfully!</p>
              )}
            </div>
            <Button type="submit" loading={isLoading} loadingText="Saving...">
              Save Changes
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Avatar */}
          <SettingsField label="Profile Photo" description="This will be displayed on your public profile.">
            <AvatarUpload initials={getInitials()} />
          </SettingsField>

          {/* Name Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="First Name"
              value={formData.firstName}
              onChange={(e) => handleChange('firstName', e.target.value)}
              required
            />
            <Input
              label="Last Name"
              value={formData.lastName}
              onChange={(e) => handleChange('lastName', e.target.value)}
              required
            />
          </div>

          {/* Contact Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              required
              disabled
              description="Contact support to change your email"
            />
            <Input
              label="Phone Number"
              type="tel"
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+234 800 000 0000"
            />
          </div>

          {/* Role-specific fields */}
          {role === 'sponsor' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Organization"
                value={formData.organization ?? ''}
                onChange={(e) => handleChange('organization', e.target.value)}
                placeholder="e.g., Dangote Foundation"
              />
              <Input
                label="Position"
                value={formData.position ?? ''}
                onChange={(e) => handleChange('position', e.target.value)}
                placeholder="e.g., Program Manager"
              />
            </div>
          )}

          {role === 'university' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Institution"
                value={formData.organization ?? ''}
                onChange={(e) => handleChange('organization', e.target.value)}
                placeholder="e.g., University of Lagos"
              />
              <Input
                label="Department"
                value={formData.position ?? ''}
                onChange={(e) => handleChange('position', e.target.value)}
                placeholder="e.g., Admissions Office"
              />
            </div>
          )}

          {/* Optional fields */}
          <Input
            label="Location"
            value={formData.location ?? ''}
            onChange={(e) => handleChange('location', e.target.value)}
            placeholder="e.g., Lagos, Nigeria"
          />

          {(role === 'sponsor' || role === 'university') && (
            <Input
              label="Website"
              type="url"
              value={formData.website ?? ''}
              onChange={(e) => handleChange('website', e.target.value)}
              placeholder="https://example.com"
            />
          )}

          {/* Bio */}
          <SettingsField
            label="Bio"
            description={role === 'student' ? 'Tell sponsors about yourself' : 'Brief description of your organization'}
          >
            <textarea
              value={formData.bio ?? ''}
              onChange={(e) => handleChange('bio', e.target.value)}
              rows={4}
              maxLength={500}
              className="w-full px-3 py-2 rounded-md border border-border bg-surface text-fg text-body-md placeholder:text-fg-placeholder focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all resize-none"
              placeholder={
                role === 'student'
                  ? 'Share your academic goals and interests...'
                  : 'Describe your organization and mission...'
              }
              aria-label="Biography"
            />
            <p className="text-label-xs text-fg-muted mt-1">
              {(formData.bio?.length ?? 0)}/500 characters
            </p>
          </SettingsField>
        </div>
      </SettingsSection>
    </form>
  )
}

ProfileForm.displayName = 'ProfileForm'

export default ProfileForm
