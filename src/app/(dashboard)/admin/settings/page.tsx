'use client'

/**
 * Admin Settings Page
 *
 * Platform-wide settings and configuration.
 */

import { useState, useEffect } from 'react'
import { Button, Card, CardHeader, CardContent, Input, useToast } from '@/interface/components/ui'
import {
  Settings,
  Save,
  Shield,
  Mail,
  CreditCard,
  Bell,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  useAdminSettings,
  useUpdateAdminSettings,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type SettingsTab = 'general' | 'security' | 'email' | 'payments' | 'notifications'

// ============================================================================
// Main Component
// ============================================================================

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')
  const { data: settings, isLoading, error: settingsError } = useAdminSettings()
  const updateMutation = useUpdateAdminSettings()
  const { success, error: showError } = useToast()

  // Initialize form data from settings
  const [formData, setFormData] = useState({
    // General
    platformName: '',
    platformUrl: '',
    supportEmail: '',
    maintenanceMode: false,
    allowRegistrations: true,
    // Security
    requireEmailVerification: true,
    sessionTimeoutHours: 24,
    maxLoginAttempts: 5,
    passwordMinLength: 12,
    require2FAForAdmins: false,
    // Email
    smtpProvider: 'resend' as 'resend' | 'smtp' | 'ses',
    smtpHost: '',
    smtpPort: 587,
    smtpUsername: '',
    smtpPassword: '',
    smtpEncryption: 'tls' as 'tls' | 'ssl',
    fromEmail: '',
    fromName: '',
    replyToEmail: '',
    testEmailEnabled: false,
    // Payments
    paymentProvider: 'paystack' as 'paystack' | 'stripe',
    paystackPublicKey: '',
    paystackSecretKey: '',
    defaultCurrency: 'NGN',
    minPaymentAmountKobo: 100000,
    maxPaymentAmountKobo: 100000000,
    paymentTimeoutMinutes: 30,
    // Notifications
    emailNotificationsEnabled: true,
    smsNotificationsEnabled: false,
    pushNotificationsEnabled: false,
    defaultNotificationChannels: ['email'] as ('email' | 'sms' | 'push')[],
  })

  // Sensitive field visibility
  const [showSensitiveFields, setShowSensitiveFields] = useState<Record<string, boolean>>({
    smtpPassword: false,
    paystackSecretKey: false,
  })

  // Load settings into form when data is available
  useEffect(() => {
    if (settings) {
      if (settings.general) {
        setFormData((f) => ({
          ...f,
          platformName: settings.general!.platformName,
          platformUrl: settings.general!.platformUrl,
          supportEmail: settings.general!.supportEmail,
          maintenanceMode: settings.general!.maintenanceMode,
          allowRegistrations: settings.general!.allowRegistrations,
        }))
      }
      if (settings.security) {
        setFormData((f) => ({
          ...f,
          requireEmailVerification: settings.security!.requireEmailVerification,
          sessionTimeoutHours: settings.security!.sessionTimeoutHours,
          maxLoginAttempts: settings.security!.maxLoginAttempts,
          passwordMinLength: settings.security!.passwordMinLength,
          require2FAForAdmins: settings.security!.require2FAForAdmins,
        }))
      }
      if (settings.email) {
        setFormData((f) => ({
          ...f,
          smtpProvider: settings.email!.smtpProvider,
          smtpHost: settings.email!.smtpHost || '',
          smtpPort: settings.email!.smtpPort || 587,
          smtpUsername: settings.email!.smtpUsername || '',
          smtpPassword: settings.email!.smtpPassword || '',
          smtpEncryption: settings.email!.smtpEncryption || 'tls',
          fromEmail: settings.email!.fromEmail,
          fromName: settings.email!.fromName,
          replyToEmail: settings.email!.replyToEmail || '',
          testEmailEnabled: settings.email!.testEmailEnabled,
        }))
      }
      if (settings.payments) {
        setFormData((f) => ({
          ...f,
          paymentProvider: settings.payments!.paymentProvider,
          paystackPublicKey: settings.payments!.paystackPublicKey || '',
          paystackSecretKey: settings.payments!.paystackSecretKey || '',
          defaultCurrency: settings.payments!.defaultCurrency,
          minPaymentAmountKobo: settings.payments!.minPaymentAmountKobo,
          maxPaymentAmountKobo: settings.payments!.maxPaymentAmountKobo,
          paymentTimeoutMinutes: settings.payments!.paymentTimeoutMinutes,
        }))
      }
      if (settings.notifications) {
        setFormData((f) => ({
          ...f,
          emailNotificationsEnabled: settings.notifications!.emailNotificationsEnabled,
          smsNotificationsEnabled: settings.notifications!.smsNotificationsEnabled,
          pushNotificationsEnabled: settings.notifications!.pushNotificationsEnabled,
          defaultNotificationChannels: settings.notifications!.defaultNotificationChannels,
        }))
      }
    }
  }, [settings])

  const handleSave = async () => {
    try {
      let settingsToSave: unknown

      switch (activeTab) {
        case 'general':
          settingsToSave = {
            platformName: formData.platformName,
            platformUrl: formData.platformUrl,
            supportEmail: formData.supportEmail,
            maintenanceMode: formData.maintenanceMode,
            allowRegistrations: formData.allowRegistrations,
          }
          break
        case 'security':
          settingsToSave = {
            requireEmailVerification: formData.requireEmailVerification,
            sessionTimeoutHours: formData.sessionTimeoutHours,
            maxLoginAttempts: formData.maxLoginAttempts,
            passwordMinLength: formData.passwordMinLength,
            require2FAForAdmins: formData.require2FAForAdmins,
          }
          break
        case 'email':
          settingsToSave = {
            smtpProvider: formData.smtpProvider,
            smtpHost: formData.smtpHost || undefined,
            smtpPort: formData.smtpPort || undefined,
            smtpUsername: formData.smtpUsername || undefined,
            smtpPassword: formData.smtpPassword || undefined,
            smtpEncryption: formData.smtpEncryption || undefined,
            fromEmail: formData.fromEmail,
            fromName: formData.fromName,
            replyToEmail: formData.replyToEmail || undefined,
            testEmailEnabled: formData.testEmailEnabled,
          }
          break
        case 'payments':
          settingsToSave = {
            paymentProvider: formData.paymentProvider,
            paystackPublicKey: formData.paystackPublicKey || undefined,
            paystackSecretKey: formData.paystackSecretKey || undefined,
            defaultCurrency: formData.defaultCurrency,
            minPaymentAmountKobo: formData.minPaymentAmountKobo,
            maxPaymentAmountKobo: formData.maxPaymentAmountKobo,
            paymentTimeoutMinutes: formData.paymentTimeoutMinutes,
          }
          break
        case 'notifications':
          settingsToSave = {
            emailNotificationsEnabled: formData.emailNotificationsEnabled,
            smsNotificationsEnabled: formData.smsNotificationsEnabled,
            pushNotificationsEnabled: formData.pushNotificationsEnabled,
            defaultNotificationChannels: formData.defaultNotificationChannels,
          }
          break
      }

      await updateMutation.mutateAsync({
        category: activeTab,
        settings: settingsToSave,
      })

      success(
        'Settings saved',
        `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} settings have been updated successfully.`
      )
    } catch (err) {
      showError(
        'Failed to save settings',
        err instanceof Error ? err.message : 'An unexpected error occurred'
      )
    }
  }

  const toggleSensitiveField = (field: string) => {
    setShowSensitiveFields((prev) => ({
      ...prev,
      [field]: !prev[field],
    }))
  }

  const tabConfig: { value: SettingsTab; label: string; icon: typeof Settings }[] = [
    { value: 'general', label: 'General', icon: Settings },
    { value: 'security', label: 'Security', icon: Shield },
    { value: 'email', label: 'Email', icon: Mail },
    { value: 'payments', label: 'Payments', icon: CreditCard },
    { value: 'notifications', label: 'Notifications', icon: Bell },
  ]

  const isSaving = updateMutation.isPending

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 bg-surface-tertiary rounded animate-pulse" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (settingsError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Platform Settings</h1>
          <p className="text-body-md text-fg-muted">Configure platform-wide settings</p>
        </div>
        <Card className="border-status-error">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-status-error">
              <Settings className="w-5 h-5" />
              <p className="text-body-sm">
                {settingsError instanceof Error ? settingsError.message : 'Failed to load settings'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Platform Settings</h1>
          <p className="text-body-md text-fg-muted">Configure platform-wide settings</p>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {/* Tabs */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 border-b border-border-light">
            {tabConfig.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 text-body-sm font-medium transition-colors border-b-2 -mb-px',
                    activeTab === tab.value
                      ? 'text-brand border-brand'
                      : 'text-fg-muted border-transparent hover:text-fg'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              )
            })}
          </div>
        </CardHeader>
        <CardContent>
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Platform Name
                </label>
                <Input
                  value={formData.platformName}
                  onChange={(e) => setFormData({ ...formData, platformName: e.target.value })}
                  disabled={isSaving}
                  placeholder="Doculet"
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Platform URL
                </label>
                <Input
                  value={formData.platformUrl}
                  onChange={(e) => setFormData({ ...formData, platformUrl: e.target.value })}
                  disabled={isSaving}
                  placeholder="https://doculet.com"
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Support Email
                </label>
                <Input
                  type="email"
                  value={formData.supportEmail}
                  onChange={(e) => setFormData({ ...formData, supportEmail: e.target.value })}
                  disabled={isSaving}
                  placeholder="support@doculet.com"
                />
              </div>
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">Maintenance Mode</h4>
                  <p className="text-body-sm text-fg-muted">
                    Enable to put the platform in maintenance mode
                  </p>
                </div>
                <Button
                  variant={formData.maintenanceMode ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({ ...formData, maintenanceMode: !formData.maintenanceMode })
                  }
                  disabled={isSaving}
                >
                  {formData.maintenanceMode ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">Allow Registrations</h4>
                  <p className="text-body-sm text-fg-muted">
                    Allow new users to register on the platform
                  </p>
                </div>
                <Button
                  variant={formData.allowRegistrations ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({ ...formData, allowRegistrations: !formData.allowRegistrations })
                  }
                  disabled={isSaving}
                >
                  {formData.allowRegistrations ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">Require Email Verification</h4>
                  <p className="text-body-sm text-fg-muted">
                    Users must verify their email before accessing the platform
                  </p>
                </div>
                <Button
                  variant={formData.requireEmailVerification ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({
                      ...formData,
                      requireEmailVerification: !formData.requireEmailVerification,
                    })
                  }
                  disabled={isSaving}
                >
                  {formData.requireEmailVerification ? 'Required' : 'Optional'}
                </Button>
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Session Timeout (hours)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={168}
                  value={formData.sessionTimeoutHours}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      sessionTimeoutHours: parseInt(e.target.value) || 24,
                    })
                  }
                  disabled={isSaving}
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Max Login Attempts
                </label>
                <Input
                  type="number"
                  min={3}
                  max={10}
                  value={formData.maxLoginAttempts}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxLoginAttempts: parseInt(e.target.value) || 5,
                    })
                  }
                  disabled={isSaving}
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Password Minimum Length
                </label>
                <Input
                  type="number"
                  min={8}
                  max={128}
                  value={formData.passwordMinLength}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      passwordMinLength: parseInt(e.target.value) || 12,
                    })
                  }
                  disabled={isSaving}
                />
              </div>
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">Require 2FA for Admins</h4>
                  <p className="text-body-sm text-fg-muted">
                    Require two-factor authentication for admin users
                  </p>
                </div>
                <Button
                  variant={formData.require2FAForAdmins ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({
                      ...formData,
                      require2FAForAdmins: !formData.require2FAForAdmins,
                    })
                  }
                  disabled={isSaving}
                >
                  {formData.require2FAForAdmins ? 'Required' : 'Optional'}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'email' && (
            <div className="space-y-4">
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  SMTP Provider
                </label>
                <select
                  value={formData.smtpProvider}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      smtpProvider: e.target.value as 'resend' | 'smtp' | 'ses',
                    })
                  }
                  disabled={isSaving}
                  className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                >
                  <option value="resend">Resend</option>
                  <option value="smtp">Custom SMTP</option>
                  <option value="ses">AWS SES</option>
                </select>
              </div>
              {formData.smtpProvider === 'smtp' && (
                <>
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">
                      SMTP Host
                    </label>
                    <Input
                      value={formData.smtpHost}
                      onChange={(e) => setFormData({ ...formData, smtpHost: e.target.value })}
                      disabled={isSaving}
                      placeholder="smtp.example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">
                      SMTP Port
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={65535}
                      value={formData.smtpPort}
                      onChange={(e) =>
                        setFormData({ ...formData, smtpPort: parseInt(e.target.value) || 587 })
                      }
                      disabled={isSaving}
                    />
                  </div>
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">
                      SMTP Username
                    </label>
                    <Input
                      value={formData.smtpUsername}
                      onChange={(e) => setFormData({ ...formData, smtpUsername: e.target.value })}
                      disabled={isSaving}
                    />
                  </div>
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">
                      SMTP Password
                    </label>
                    <div className="relative">
                      <Input
                        type={showSensitiveFields.smtpPassword ? 'text' : 'password'}
                        value={formData.smtpPassword}
                        onChange={(e) =>
                          setFormData({ ...formData, smtpPassword: e.target.value })
                        }
                        disabled={isSaving}
                        placeholder="Leave blank to keep existing"
                      />
                      <button
                        type="button"
                        onClick={() => toggleSensitiveField('smtpPassword')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
                      >
                        {showSensitiveFields.smtpPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">
                      SMTP Encryption
                    </label>
                    <select
                      value={formData.smtpEncryption}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          smtpEncryption: e.target.value as 'tls' | 'ssl',
                        })
                      }
                      disabled={isSaving}
                      className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                    >
                      <option value="tls">TLS</option>
                      <option value="ssl">SSL</option>
                    </select>
                  </div>
                </>
              )}
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  From Email
                </label>
                <Input
                  type="email"
                  value={formData.fromEmail}
                  onChange={(e) => setFormData({ ...formData, fromEmail: e.target.value })}
                  disabled={isSaving}
                  placeholder="noreply@doculet.com"
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  From Name
                </label>
                <Input
                  value={formData.fromName}
                  onChange={(e) => setFormData({ ...formData, fromName: e.target.value })}
                  disabled={isSaving}
                  placeholder="Doculet"
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Reply-To Email (optional)
                </label>
                <Input
                  type="email"
                  value={formData.replyToEmail}
                  onChange={(e) => setFormData({ ...formData, replyToEmail: e.target.value })}
                  disabled={isSaving}
                  placeholder="support@doculet.com"
                />
              </div>
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">Test Email Enabled</h4>
                  <p className="text-body-sm text-fg-muted">
                    Enable test email functionality
                  </p>
                </div>
                <Button
                  variant={formData.testEmailEnabled ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({ ...formData, testEmailEnabled: !formData.testEmailEnabled })
                  }
                  disabled={isSaving}
                >
                  {formData.testEmailEnabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Payment Provider
                </label>
                <select
                  value={formData.paymentProvider}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      paymentProvider: e.target.value as 'paystack' | 'stripe',
                    })
                  }
                  disabled={isSaving}
                  className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                >
                  <option value="paystack">PayStack</option>
                  <option value="stripe">Stripe</option>
                </select>
              </div>
              {formData.paymentProvider === 'paystack' && (
                <>
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">
                      PayStack Public Key
                    </label>
                    <Input
                      value={formData.paystackPublicKey}
                      onChange={(e) =>
                        setFormData({ ...formData, paystackPublicKey: e.target.value })
                      }
                      disabled={isSaving}
                      placeholder="pk_test_..."
                    />
                  </div>
                  <div>
                    <label className="block text-body-sm font-medium text-fg mb-2">
                      PayStack Secret Key
                    </label>
                    <div className="relative">
                      <Input
                        type={showSensitiveFields.paystackSecretKey ? 'text' : 'password'}
                        value={formData.paystackSecretKey}
                        onChange={(e) =>
                          setFormData({ ...formData, paystackSecretKey: e.target.value })
                        }
                        disabled={isSaving}
                        placeholder="Leave blank to keep existing"
                      />
                      <button
                        type="button"
                        onClick={() => toggleSensitiveField('paystackSecretKey')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted hover:text-fg"
                      >
                        {showSensitiveFields.paystackSecretKey ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Default Currency
                </label>
                <Input
                  value={formData.defaultCurrency}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      defaultCurrency: e.target.value.toUpperCase().slice(0, 3),
                    })
                  }
                  disabled={isSaving}
                  placeholder="NGN"
                  maxLength={3}
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Min Payment Amount (kobo)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={formData.minPaymentAmountKobo}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      minPaymentAmountKobo: parseInt(e.target.value) || 0,
                    })
                  }
                  disabled={isSaving}
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Max Payment Amount (kobo)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={formData.maxPaymentAmountKobo}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxPaymentAmountKobo: parseInt(e.target.value) || 0,
                    })
                  }
                  disabled={isSaving}
                />
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Payment Timeout (minutes)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={1440}
                  value={formData.paymentTimeoutMinutes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      paymentTimeoutMinutes: parseInt(e.target.value) || 30,
                    })
                  }
                  disabled={isSaving}
                />
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">Email Notifications</h4>
                  <p className="text-body-sm text-fg-muted">
                    Enable email notification channel
                  </p>
                </div>
                <Button
                  variant={formData.emailNotificationsEnabled ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({
                      ...formData,
                      emailNotificationsEnabled: !formData.emailNotificationsEnabled,
                    })
                  }
                  disabled={isSaving}
                >
                  {formData.emailNotificationsEnabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">SMS Notifications</h4>
                  <p className="text-body-sm text-fg-muted">
                    Enable SMS notification channel
                  </p>
                </div>
                <Button
                  variant={formData.smsNotificationsEnabled ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({
                      ...formData,
                      smsNotificationsEnabled: !formData.smsNotificationsEnabled,
                    })
                  }
                  disabled={isSaving}
                >
                  {formData.smsNotificationsEnabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
              <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
                <div>
                  <h4 className="font-medium text-fg mb-1">Push Notifications</h4>
                  <p className="text-body-sm text-fg-muted">
                    Enable push notification channel
                  </p>
                </div>
                <Button
                  variant={formData.pushNotificationsEnabled ? 'primary' : 'outline'}
                  onClick={() =>
                    setFormData({
                      ...formData,
                      pushNotificationsEnabled: !formData.pushNotificationsEnabled,
                    })
                  }
                  disabled={isSaving}
                >
                  {formData.pushNotificationsEnabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">
                  Default Notification Channels
                </label>
                <div className="space-y-2">
                  {(['email', 'sms', 'push'] as const).map((channel) => (
                    <label key={channel} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.defaultNotificationChannels.includes(channel)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({
                              ...formData,
                              defaultNotificationChannels: [
                                ...formData.defaultNotificationChannels,
                                channel,
                              ],
                            })
                          } else {
                            setFormData({
                              ...formData,
                              defaultNotificationChannels:
                                formData.defaultNotificationChannels.filter((c) => c !== channel),
                            })
                          }
                        }}
                        disabled={isSaving}
                        className="w-4 h-4 rounded border-border text-brand focus:ring-brand/20"
                      />
                      <span className="text-body-sm text-fg capitalize">{channel}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
