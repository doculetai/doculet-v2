'use client'

/**
 * Privacy Settings Component
 *
 * Privacy controls including visibility settings, data export, and more.
 */

import { useState } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { SettingsSection, SettingsField } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export type ProfileVisibility = 'public' | 'sponsors_only' | 'private'

export interface PrivacyPreferences {
  profileVisibility: ProfileVisibility
  showVerificationStatus: boolean
  showTrustScore: boolean
  allowSearchEngineIndexing: boolean
  shareAnalytics: boolean
}

export interface PrivacySettingsProps {
  /** Initial privacy preferences */
  initialPreferences: PrivacyPreferences
  /** User role */
  role: 'student' | 'sponsor' | 'university'
  /** Callback when preferences are saved */
  onSave?: (preferences: PrivacyPreferences) => Promise<void>
  /** Additional CSS classes */
  className?: string
}

// ============================================================================
// Toggle Switch Component
// ============================================================================

function Toggle({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`
        relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full
        border-2 border-transparent transition-colors duration-200 ease-in-out
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed
        ${checked ? 'bg-brand' : 'bg-border-medium'}
      `}
    >
      <span
        className={`
          pointer-events-none inline-block h-5 w-5 transform rounded-full
          bg-white shadow ring-0 transition duration-200 ease-in-out
          ${checked ? 'translate-x-5' : 'translate-x-0'}
        `}
      />
    </button>
  )
}

// ============================================================================
// Radio Option Component
// ============================================================================

function RadioOption({
  label,
  description,
  value,
  selected,
  onSelect,
}: {
  label: string
  description: string
  value: ProfileVisibility
  selected: boolean
  onSelect: (value: ProfileVisibility) => void
}) {
  return (
    <label
      className={`
        flex items-start gap-3 p-4 rounded-xl cursor-pointer transition-all
        ${selected
          ? 'bg-brand-primary-subtle border border-brand/30'
          : 'bg-surface-tertiary/50 border border-transparent hover:bg-surface-hover'
        }
      `}
    >
      <input
        type="radio"
        name="profileVisibility"
        value={value}
        checked={selected}
        onChange={() => onSelect(value)}
        className="mt-1 w-4 h-4 text-brand border-border focus:ring-brand/20"
      />
      <div>
        <p className={`text-body-sm font-medium ${selected ? 'text-brand' : 'text-fg'}`}>
          {label}
        </p>
        <p className="text-body-xs text-fg-muted mt-0.5">{description}</p>
      </div>
    </label>
  )
}

// ============================================================================
// Privacy Settings Component
// ============================================================================

export function PrivacySettings({
  initialPreferences,
  role,
  onSave,
  className,
}: PrivacySettingsProps) {
  const [preferences, setPreferences] = useState<PrivacyPreferences>(initialPreferences)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleChange = <K extends keyof PrivacyPreferences>(
    key: K,
    value: PrivacyPreferences[K]
  ) => {
    setPreferences((prev) => ({ ...prev, [key]: value }))
    setError(null)
    setSuccess(false)
  }

  const handleSave = async () => {
    setIsLoading(true)
    setError(null)
    setSuccess(false)

    try {
      if (onSave) {
        await onSave(preferences)
      }
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences')
    } finally {
      setIsLoading(false)
    }
  }

  const visibilityOptions: Array<{
    value: ProfileVisibility
    label: string
    description: string
  }> = role === 'student'
    ? [
        {
          value: 'public',
          label: 'Public',
          description: 'Anyone can view your profile and verification status',
        },
        {
          value: 'sponsors_only',
          label: 'Sponsors Only',
          description: 'Only verified sponsors can view your profile',
        },
        {
          value: 'private',
          label: 'Private',
          description: 'Only you can see your profile. Share via verification links.',
        },
      ]
    : [
        {
          value: 'public',
          label: 'Public',
          description: 'Your organization profile is visible to everyone',
        },
        {
          value: 'private',
          label: 'Private',
          description: 'Your profile is only visible to connected users',
        },
      ]

  return (
    <div className={className}>
      <SettingsSection
        title="Privacy Settings"
        description="Control who can see your information and how your data is used."
        footer={
          <div className="flex items-center justify-between">
            <div>
              {error && (
                <p className="text-body-xs text-error" role="alert">{error}</p>
              )}
              {success && (
                <p className="text-body-xs text-success" role="status">Settings saved!</p>
              )}
            </div>
            <Button onClick={handleSave} loading={isLoading} loadingText="Saving...">
              Save Settings
            </Button>
          </div>
        }
      >
        <div className="space-y-8">
          {/* Profile Visibility */}
          <SettingsField
            label="Profile Visibility"
            description="Choose who can view your profile information"
          >
            <div className="space-y-2 mt-3">
              {visibilityOptions.map((option) => (
                <RadioOption
                  key={option.value}
                  label={option.label}
                  description={option.description}
                  value={option.value}
                  selected={preferences.profileVisibility === option.value}
                  onSelect={(value) => handleChange('profileVisibility', value)}
                />
              ))}
            </div>
          </SettingsField>

          {/* Additional Privacy Options */}
          <div className="space-y-4 pt-6 border-t border-border-light">
            {role === 'student' && (
              <>
                <SettingsField
                  label="Show Verification Status"
                  description="Display your document verification status on your profile"
                  horizontal
                >
                  <Toggle
                    checked={preferences.showVerificationStatus}
                    onChange={(checked) => handleChange('showVerificationStatus', checked)}
                    label="Show verification status"
                  />
                </SettingsField>

                <SettingsField
                  label="Show Trust Score"
                  description="Display your trust score on your profile"
                  horizontal
                >
                  <Toggle
                    checked={preferences.showTrustScore}
                    onChange={(checked) => handleChange('showTrustScore', checked)}
                    label="Show trust score"
                  />
                </SettingsField>
              </>
            )}

            <SettingsField
              label="Search Engine Indexing"
              description="Allow search engines to index your public profile"
              horizontal
            >
              <Toggle
                checked={preferences.allowSearchEngineIndexing}
                onChange={(checked) => handleChange('allowSearchEngineIndexing', checked)}
                label="Allow search engine indexing"
              />
            </SettingsField>

            <SettingsField
              label="Share Usage Analytics"
              description="Help improve Doculet by sharing anonymous usage data"
              horizontal
            >
              <Toggle
                checked={preferences.shareAnalytics}
                onChange={(checked) => handleChange('shareAnalytics', checked)}
                label="Share usage analytics"
              />
            </SettingsField>
          </div>
        </div>
      </SettingsSection>
    </div>
  )
}

PrivacySettings.displayName = 'PrivacySettings'

export default PrivacySettings
