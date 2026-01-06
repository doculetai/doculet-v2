'use client'

/**
 * Notification Preferences Component
 *
 * Configure notification preferences per channel (email, push, in-app)
 * and per event type.
 */

import { useState } from 'react'

import { Button } from '@/interface/components/ui/Button'
import { SettingsSection } from './SettingsSection'

// ============================================================================
// Types
// ============================================================================

export type NotificationChannel = 'email' | 'push' | 'inApp'

export interface NotificationPreference {
  id: string
  label: string
  description: string
  email: boolean
  push: boolean
  inApp: boolean
}

export interface NotificationCategory {
  id: string
  label: string
  preferences: NotificationPreference[]
}

export interface NotificationPreferencesProps {
  /** Notification categories with preferences */
  categories: NotificationCategory[]
  /** Callback when preferences are saved */
  onSave?: (categories: NotificationCategory[]) => Promise<void>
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
// Notification Preferences Component
// ============================================================================

export function NotificationPreferences({
  categories: initialCategories,
  onSave,
  className,
}: NotificationPreferencesProps) {
  const [categories, setCategories] = useState<NotificationCategory[]>(initialCategories)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleToggle = (
    categoryId: string,
    preferenceId: string,
    channel: NotificationChannel
  ) => {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === categoryId
          ? {
              ...cat,
              preferences: cat.preferences.map((pref) =>
                pref.id === preferenceId
                  ? { ...pref, [channel]: !pref[channel] }
                  : pref
              ),
            }
          : cat
      )
    )
    setError(null)
    setSuccess(false)
  }

  const handleSave = async () => {
    setIsLoading(true)
    setError(null)
    setSuccess(false)

    try {
      if (onSave) {
        await onSave(categories)
      }
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={className}>
      <SettingsSection
        title="Notification Preferences"
        description="Choose how and when you want to be notified about important updates."
        footer={
          <div className="flex items-center justify-between">
            <div>
              {error && (
                <p className="text-body-xs text-error" role="alert">{error}</p>
              )}
              {success && (
                <p className="text-body-xs text-success" role="status">Preferences saved!</p>
              )}
            </div>
            <Button onClick={handleSave} loading={isLoading} loadingText="Saving...">
              Save Preferences
            </Button>
          </div>
        }
      >
        {/* Channel Headers */}
        <div className="hidden sm:grid sm:grid-cols-[1fr,auto,auto,auto] gap-4 items-center pb-4 border-b border-border-light mb-4">
          <div />
          <div className="w-16 text-center">
            <span className="text-label-xs text-fg-muted uppercase tracking-wider">Email</span>
          </div>
          <div className="w-16 text-center">
            <span className="text-label-xs text-fg-muted uppercase tracking-wider">Push</span>
          </div>
          <div className="w-16 text-center">
            <span className="text-label-xs text-fg-muted uppercase tracking-wider">In-App</span>
          </div>
        </div>

        <div className="space-y-8">
          {categories.map((category) => (
            <div key={category.id}>
              <h3 className="text-label-md text-fg font-medium mb-4">
                {category.label}
              </h3>
              <div className="space-y-4">
                {category.preferences.map((pref) => (
                  <div
                    key={pref.id}
                    className="sm:grid sm:grid-cols-[1fr,auto,auto,auto] gap-4 items-center p-4 rounded-lg bg-surface-tertiary/50"
                  >
                    <div className="mb-3 sm:mb-0">
                      <p className="text-body-sm text-fg font-medium">{pref.label}</p>
                      <p className="text-body-xs text-fg-muted mt-0.5">{pref.description}</p>
                    </div>

                    {/* Mobile view: inline labels */}
                    <div className="flex sm:hidden items-center justify-between gap-4 mt-3">
                      <div className="flex items-center gap-2">
                        <span className="text-label-xs text-fg-muted">Email</span>
                        <Toggle
                          checked={pref.email}
                          onChange={() => handleToggle(category.id, pref.id, 'email')}
                          label={`${pref.label} email notifications`}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-label-xs text-fg-muted">Push</span>
                        <Toggle
                          checked={pref.push}
                          onChange={() => handleToggle(category.id, pref.id, 'push')}
                          label={`${pref.label} push notifications`}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-label-xs text-fg-muted">In-App</span>
                        <Toggle
                          checked={pref.inApp}
                          onChange={() => handleToggle(category.id, pref.id, 'inApp')}
                          label={`${pref.label} in-app notifications`}
                        />
                      </div>
                    </div>

                    {/* Desktop view: hidden labels */}
                    <div className="hidden sm:flex w-16 justify-center">
                      <Toggle
                        checked={pref.email}
                        onChange={() => handleToggle(category.id, pref.id, 'email')}
                        label={`${pref.label} email notifications`}
                      />
                    </div>
                    <div className="hidden sm:flex w-16 justify-center">
                      <Toggle
                        checked={pref.push}
                        onChange={() => handleToggle(category.id, pref.id, 'push')}
                        label={`${pref.label} push notifications`}
                      />
                    </div>
                    <div className="hidden sm:flex w-16 justify-center">
                      <Toggle
                        checked={pref.inApp}
                        onChange={() => handleToggle(category.id, pref.id, 'inApp')}
                        label={`${pref.label} in-app notifications`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SettingsSection>
    </div>
  )
}

NotificationPreferences.displayName = 'NotificationPreferences'

export default NotificationPreferences
