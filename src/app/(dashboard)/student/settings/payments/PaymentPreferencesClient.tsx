'use client'

/**
 * Payment Preferences Client Component
 *
 * Form for managing payment preferences including default payment method,
 * auto-renewal, email receipts, and save payment methods.
 */

import { useState, useEffect } from 'react'
import { Button, Card, CardContent, CardHeader } from '@/interface/components/ui'
import { cn } from '@/lib/utils'
import {
  usePaymentPreferences,
  useUpdatePaymentPreferences,
} from '@/lib/react-query/hooks/payment-preferences'
import type { PaymentPreferencesDTO } from '@/application/dto'
import { CreditCard, CheckCircle2, AlertCircle } from 'lucide-react'

// Type alias for backwards compatibility
type PaymentPreferences = PaymentPreferencesDTO

export function PaymentPreferencesClient() {
  const { data: preferences, isLoading, error } = usePaymentPreferences()
  const updatePreferences = useUpdatePaymentPreferences()

  const [formData, setFormData] = useState<PaymentPreferences>({
    defaultPaymentMethod: 'card',
    autoRenewal: true,
    emailReceipts: true,
    savePaymentMethods: false,
  })

  const [isDirty, setIsDirty] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Load preferences when available
  useEffect(() => {
    if (preferences) {
      // Intentional setState in effect - syncing form state from props
      setFormData({
        defaultPaymentMethod: preferences.defaultPaymentMethod || 'card',
        autoRenewal: preferences.autoRenewal ?? true,
        emailReceipts: preferences.emailReceipts ?? true,
        savePaymentMethods: preferences.savePaymentMethods ?? false,
      })
      setIsDirty(false)
    }
  }, [preferences])

  // Handle form changes
  const handleChange = (field: keyof PaymentPreferences, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setIsDirty(true)
    setSaveSuccess(false)
  }

  // Handle save
  const handleSave = async () => {
    try {
      await updatePreferences.mutateAsync(formData)
      setIsDirty(false)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      console.error('Failed to save preferences:', err)
    }
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <Card className="border-status-error/20">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 text-status-error">
            <AlertCircle className="w-5 h-5" />
            <p className="text-body-md">
              {error instanceof Error ? error.message : 'Failed to load payment preferences'}
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-heading-md font-semibold text-fg">Payment Preferences</h2>
        <p className="text-body-sm text-fg-muted mt-1">
          Manage your payment method preferences and receipt settings
        </p>
      </div>

      {/* Success Message */}
      {saveSuccess && (
        <div className="flex items-center gap-2 p-4 bg-status-success-subtle border border-status-success/20 rounded-lg">
          <CheckCircle2 className="w-5 h-5 text-status-success" />
          <p className="text-body-sm text-status-success">Preferences saved successfully</p>
        </div>
      )}

      {/* Default Payment Method */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-brand" />
            <h3 className="text-heading-md text-fg">Default Payment Method</h3>
          </div>
          <p className="text-body-sm text-fg-muted mt-1">
            Choose your preferred payment method for future transactions
          </p>
        </CardHeader>
        <CardContent>
          <select
            value={formData.defaultPaymentMethod || 'card'}
            onChange={(e) =>
              handleChange('defaultPaymentMethod', e.target.value as PaymentPreferences['defaultPaymentMethod'])
            }
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
          >
            <option value="card">Card</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="ussd">USSD</option>
            <option value="qr">QR Code</option>
            <option value="mobile_money">Mobile Money</option>
            <option value="bank">Bank</option>
          </select>
        </CardContent>
      </Card>

      {/* Auto-Renewal */}
      <Card>
        <CardHeader>
          <h3 className="text-heading-md text-fg">Auto-Renewal</h3>
          <p className="text-body-sm text-fg-muted mt-1">
            Automatically renew your subscription when it expires
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-label-md text-fg">Enable Auto-Renewal</p>
              <p className="text-body-xs text-fg-muted mt-1">
                Your subscription will automatically renew at the end of each billing period
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={formData.autoRenewal}
              onClick={() => handleChange('autoRenewal', !formData.autoRenewal)}
              className={cn(
                'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full',
                'border-2 border-transparent transition-colors duration-200 ease-in-out',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                formData.autoRenewal ? 'bg-brand' : 'bg-border-medium'
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full',
                  'bg-white shadow ring-0 transition duration-200 ease-in-out',
                  formData.autoRenewal ? 'translate-x-5' : 'translate-x-0'
                )}
              />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Email Receipts */}
      <Card>
        <CardHeader>
          <h3 className="text-heading-md text-fg">Email Receipts</h3>
          <p className="text-body-sm text-fg-muted mt-1">
            Receive email receipts for all payment transactions
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-label-md text-fg">Send Email Receipts</p>
              <p className="text-body-xs text-fg-muted mt-1">
                You'll receive an email confirmation for every payment
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={formData.emailReceipts}
              onClick={() => handleChange('emailReceipts', !formData.emailReceipts)}
              className={cn(
                'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full',
                'border-2 border-transparent transition-colors duration-200 ease-in-out',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                formData.emailReceipts ? 'bg-brand' : 'bg-border-medium'
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full',
                  'bg-white shadow ring-0 transition duration-200 ease-in-out',
                  formData.emailReceipts ? 'translate-x-5' : 'translate-x-0'
                )}
              />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Save Payment Methods */}
      <Card>
        <CardHeader>
          <h3 className="text-heading-md text-fg">Save Payment Methods</h3>
          <p className="text-body-sm text-fg-muted mt-1">
            Save payment methods for faster checkout (coming soon)
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-label-md text-fg">Save Payment Methods</p>
              <p className="text-body-xs text-fg-muted mt-1">
                Store payment methods securely for future use
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={formData.savePaymentMethods}
              onClick={() => handleChange('savePaymentMethods', !formData.savePaymentMethods)}
              disabled
              className={cn(
                'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full',
                'border-2 border-transparent transition-colors duration-200 ease-in-out',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                formData.savePaymentMethods ? 'bg-brand' : 'bg-border-medium'
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-5 w-5 transform rounded-full',
                  'bg-white shadow ring-0 transition duration-200 ease-in-out',
                  formData.savePaymentMethods ? 'translate-x-5' : 'translate-x-0'
                )}
              />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          variant="primary"
          onClick={handleSave}
          disabled={!isDirty || updatePreferences.isPending}
          className="flex items-center gap-2"
        >
          {updatePreferences.isPending ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Save Preferences
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

