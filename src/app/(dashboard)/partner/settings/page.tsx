'use client'

/**
 * Partner Settings Page
 *
 * Comprehensive partner settings with:
 * - Company Information section (name, website, logo, description)
 * - Contact Information section (name, email, phone)
 * - Security Settings section (IP allowlist, 2FA, webhook signature)
 * - Notification Preferences section (email alerts)
 * - Danger Zone (regenerate keys, delete account)
 */

import { useState, useCallback, useRef } from 'react'
import { Button, Card, CardHeader, CardContent, Input, Modal, ModalFooter } from '@/interface/components/ui'
import { useToast } from '@/interface/components/ui'
import {
  Save,
  Building2,
  Mail,
  Phone,
  Globe,
  Shield,
  Bell,
  AlertTriangle,
  Upload,
  X,
  Trash2,
  Lock,
  CheckCircle2,
  RefreshCw,
  Image as ImageIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

interface PartnerSettings {
  // Company Information
  companyName: string
  websiteUrl: string
  logoUrl: string
  description: string

  // Contact Information
  primaryContactName: string
  primaryContactEmail: string
  primaryContactPhone: string

  // Security Settings
  ipAllowlist: string[]
  require2FA: boolean
  webhookSignatureAlgorithm: 'HMAC-SHA256' | 'HMAC-SHA512'

  // Notification Preferences
  notifyFailedWebhooks: boolean
  notifyRateLimitWarnings: boolean
  notifySecurityEvents: boolean
}

// ============================================================================
// Main Component
// ============================================================================

export default function PartnerSettingsPage() {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showRegenerateModal, setShowRegenerateModal] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const toast = useToast()

  // Form state
  const [formData, setFormData] = useState<PartnerSettings>({
    companyName: 'Tech Solutions Inc.',
    websiteUrl: 'https://techsolutions.com',
    logoUrl: '',
    description: 'Leading provider of document verification and identity services.',

    primaryContactName: 'John Smith',
    primaryContactEmail: 'partner@techsolutions.com',
    primaryContactPhone: '+234 812 345 6789',

    ipAllowlist: ['192.168.1.1', '10.0.0.0/24'],
    require2FA: true,
    webhookSignatureAlgorithm: 'HMAC-SHA256',

    notifyFailedWebhooks: true,
    notifyRateLimitWarnings: true,
    notifySecurityEvents: true,
  })

  // Original data for canceling edits
  const [originalData, setOriginalData] = useState<PartnerSettings>(formData)

  // Handle form changes
  const handleChange = (field: keyof PartnerSettings, value: unknown) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // Start editing a section
  const startEditing = (section: string) => {
    setOriginalData(formData)
    setActiveSection(section)
    setIsEditing(true)
  }

  // Cancel editing
  const cancelEditing = () => {
    setFormData(originalData)
    setIsEditing(false)
    setActiveSection(null)
  }

  // Save changes
  const handleSave = async () => {
    setIsSaving(true)
    try {
      // TODO: Implement API call to save settings
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success('Settings saved successfully')
      setIsEditing(false)
      setActiveSection(null)
    } catch (error) {
      console.error('Failed to save settings:', error)
      toast.error('Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  // Handle logo upload
  const handleLogoUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // In production, this would upload to storage and get URL
      const reader = new FileReader()
      reader.onload = (e) => {
        handleChange('logoUrl', e.target?.result as string)
      }
      reader.readAsDataURL(file)
      toast.success('Logo uploaded successfully')
    }
  }, [toast])

  // Handle IP allowlist update
  const handleIpAllowlistChange = (value: string) => {
    const ips = value.split(',').map(ip => ip.trim()).filter(Boolean)
    handleChange('ipAllowlist', ips)
  }

  // Handle regenerate all API keys
  const handleRegenerateKeys = async () => {
    try {
      // TODO: Implement API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success('All API keys have been regenerated')
      setShowRegenerateModal(false)
    } catch (error) {
      console.error('Failed to regenerate keys:', error)
      toast.error('Failed to regenerate API keys')
    }
  }

  // Handle delete account
  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== formData.companyName) {
      toast.error('Please type your company name to confirm')
      return
    }

    try {
      // TODO: Implement API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      toast.success('Account deletion request submitted')
      setShowDeleteModal(false)
      // Redirect to landing page
    } catch (error) {
      console.error('Failed to delete account:', error)
      toast.error('Failed to submit deletion request')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Settings</h1>
          <p className="text-body-md text-fg-muted">Manage your partner account settings and preferences</p>
        </div>
        {isEditing && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={cancelEditing}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              loading={isSaving}
              loadingText="Saving..."
              className="flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>
        )}
      </div>

      {/* Company Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-brand" />
              <div>
                <h2 className="text-heading-md font-semibold text-fg">Company Information</h2>
                <p className="text-body-sm text-fg-muted">Your organization details</p>
              </div>
            </div>
            {!isEditing && (
              <Button variant="outline" size="sm" onClick={() => startEditing('company')}>
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Logo */}
            <div className="md:col-span-2">
              <label className="block text-body-sm font-medium text-fg mb-2">Company Logo</label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-lg border border-border-light bg-surface-tertiary flex items-center justify-center overflow-hidden">
                  {formData.logoUrl ? (
                    <img src={formData.logoUrl} alt="Company logo" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-fg-muted" />
                  )}
                </div>
                {isEditing && activeSection === 'company' && (
                  <div className="flex items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => logoInputRef.current?.click()}
                      className="flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Upload
                    </Button>
                    {formData.logoUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleChange('logoUrl', '')}
                        className="text-status-error"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Company Name */}
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Company Name</label>
              {isEditing && activeSection === 'company' ? (
                <Input
                  value={formData.companyName}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  disabled={isSaving}
                />
              ) : (
                <p className="text-body-md text-fg">{formData.companyName}</p>
              )}
            </div>

            {/* Website */}
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Website URL</label>
              {isEditing && activeSection === 'company' ? (
                <Input
                  type="url"
                  value={formData.websiteUrl}
                  onChange={(e) => handleChange('websiteUrl', e.target.value)}
                  placeholder="https://example.com"
                  disabled={isSaving}
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-fg-muted" />
                  <a
                    href={formData.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-body-md text-brand hover:text-brand-hover"
                  >
                    {formData.websiteUrl}
                  </a>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className="block text-body-sm font-medium text-fg mb-2">Description</label>
              {isEditing && activeSection === 'company' ? (
                <textarea
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border-light bg-surface text-fg text-body-sm min-h-24 focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                  disabled={isSaving}
                />
              ) : (
                <p className="text-body-md text-fg-muted">{formData.description}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-brand" />
              <div>
                <h2 className="text-heading-md font-semibold text-fg">Contact Information</h2>
                <p className="text-body-sm text-fg-muted">Primary contact for your account</p>
              </div>
            </div>
            {!isEditing && (
              <Button variant="outline" size="sm" onClick={() => startEditing('contact')}>
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Contact Name */}
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Contact Name</label>
              {isEditing && activeSection === 'contact' ? (
                <Input
                  value={formData.primaryContactName}
                  onChange={(e) => handleChange('primaryContactName', e.target.value)}
                  disabled={isSaving}
                />
              ) : (
                <p className="text-body-md text-fg">{formData.primaryContactName}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Email</label>
              {isEditing && activeSection === 'contact' ? (
                <Input
                  type="email"
                  value={formData.primaryContactEmail}
                  onChange={(e) => handleChange('primaryContactEmail', e.target.value)}
                  disabled={isSaving}
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-fg-muted" />
                  <p className="text-body-md text-fg">{formData.primaryContactEmail}</p>
                </div>
              )}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Phone</label>
              {isEditing && activeSection === 'contact' ? (
                <Input
                  type="tel"
                  value={formData.primaryContactPhone}
                  onChange={(e) => handleChange('primaryContactPhone', e.target.value)}
                  disabled={isSaving}
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-fg-muted" />
                  <p className="text-body-md text-fg">{formData.primaryContactPhone}</p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand" />
              <div>
                <h2 className="text-heading-md font-semibold text-fg">Security Settings</h2>
                <p className="text-body-sm text-fg-muted">Configure security options for your account</p>
              </div>
            </div>
            {!isEditing && (
              <Button variant="outline" size="sm" onClick={() => startEditing('security')}>
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* IP Allowlist */}
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">
                IP Allowlist
                <span className="text-fg-muted font-normal ml-2">(comma-separated)</span>
              </label>
              {isEditing && activeSection === 'security' ? (
                <>
                  <Input
                    value={formData.ipAllowlist.join(', ')}
                    onChange={(e) => handleIpAllowlistChange(e.target.value)}
                    placeholder="192.168.1.1, 10.0.0.0/24"
                    disabled={isSaving}
                  />
                  <p className="text-body-xs text-fg-muted mt-1">
                    Only requests from these IPs will be allowed. Supports CIDR notation.
                  </p>
                </>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {formData.ipAllowlist.length > 0 ? (
                    formData.ipAllowlist.map((ip, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-surface-tertiary rounded text-body-sm font-mono text-fg"
                      >
                        {ip}
                      </span>
                    ))
                  ) : (
                    <span className="text-body-sm text-fg-muted">All IPs allowed</span>
                  )}
                </div>
              )}
            </div>

            {/* 2FA Requirement */}
            <div className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg">
              <div>
                <h4 className="font-medium text-fg">Require 2FA for Team</h4>
                <p className="text-body-sm text-fg-muted">
                  All team members must enable two-factor authentication
                </p>
              </div>
              {isEditing && activeSection === 'security' ? (
                <button
                  onClick={() => handleChange('require2FA', !formData.require2FA)}
                  className={cn(
                    'w-12 h-6 rounded-full transition-colors relative',
                    formData.require2FA ? 'bg-brand' : 'bg-surface-hover'
                  )}
                  disabled={isSaving}
                >
                  <span
                    className={cn(
                      'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                      formData.require2FA ? 'translate-x-7' : 'translate-x-1'
                    )}
                  />
                </button>
              ) : (
                <span className={cn(
                  'text-body-sm font-medium',
                  formData.require2FA ? 'text-status-success' : 'text-fg-muted'
                )}>
                  {formData.require2FA ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>

            {/* Webhook Signature Algorithm */}
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">
                Webhook Signature Algorithm
              </label>
              {isEditing && activeSection === 'security' ? (
                <div className="flex gap-3">
                  {(['HMAC-SHA256', 'HMAC-SHA512'] as const).map((algo) => (
                    <button
                      key={algo}
                      onClick={() => handleChange('webhookSignatureAlgorithm', algo)}
                      className={cn(
                        'px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                        formData.webhookSignatureAlgorithm === algo
                          ? 'bg-brand text-white'
                          : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                      )}
                      disabled={isSaving}
                    >
                      {algo}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-fg-muted" />
                  <span className="text-body-md text-fg">{formData.webhookSignatureAlgorithm}</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-brand" />
              <div>
                <h2 className="text-heading-md font-semibold text-fg">Notification Preferences</h2>
                <p className="text-body-sm text-fg-muted">Configure email alerts and notifications</p>
              </div>
            </div>
            {!isEditing && (
              <Button variant="outline" size="sm" onClick={() => startEditing('notifications')}>
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              {
                key: 'notifyFailedWebhooks' as const,
                label: 'Failed Webhooks',
                description: 'Get notified when webhook deliveries fail',
              },
              {
                key: 'notifyRateLimitWarnings' as const,
                label: 'Rate Limit Warnings',
                description: 'Get notified when approaching rate limits',
              },
              {
                key: 'notifySecurityEvents' as const,
                label: 'Security Events',
                description: 'Get notified about security-related events',
              },
            ].map((pref) => (
              <div
                key={pref.key}
                className="flex items-center justify-between p-4 bg-surface-tertiary rounded-lg"
              >
                <div>
                  <h4 className="font-medium text-fg">{pref.label}</h4>
                  <p className="text-body-sm text-fg-muted">{pref.description}</p>
                </div>
                {isEditing && activeSection === 'notifications' ? (
                  <button
                    onClick={() => handleChange(pref.key, !formData[pref.key])}
                    className={cn(
                      'w-12 h-6 rounded-full transition-colors relative',
                      formData[pref.key] ? 'bg-brand' : 'bg-surface-hover'
                    )}
                    disabled={isSaving}
                  >
                    <span
                      className={cn(
                        'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                        formData[pref.key] ? 'translate-x-7' : 'translate-x-1'
                      )}
                    />
                  </button>
                ) : (
                  <span className={cn(
                    'flex items-center gap-1 text-body-sm font-medium',
                    formData[pref.key] ? 'text-status-success' : 'text-fg-muted'
                  )}>
                    {formData[pref.key] ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Enabled
                      </>
                    ) : (
                      'Disabled'
                    )}
                  </span>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-status-error/30">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-status-error" />
            <div>
              <h2 className="text-heading-md font-semibold text-fg">Danger Zone</h2>
              <p className="text-body-sm text-fg-muted">Irreversible and destructive actions</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Regenerate API Keys */}
            <div className="flex items-center justify-between p-4 bg-status-error-subtle rounded-lg">
              <div>
                <h4 className="font-medium text-fg">Regenerate All API Keys</h4>
                <p className="text-body-sm text-fg-muted">
                  This will invalidate all existing API keys. Your integrations will stop working until updated.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setShowRegenerateModal(true)}
                className="flex items-center gap-2 text-status-error border-status-error hover:bg-status-error hover:text-white"
              >
                <RefreshCw className="w-4 h-4" />
                Regenerate Keys
              </Button>
            </div>

            {/* Delete Account */}
            <div className="flex items-center justify-between p-4 bg-status-error-subtle rounded-lg">
              <div>
                <h4 className="font-medium text-fg">Delete Partner Account</h4>
                <p className="text-body-sm text-fg-muted">
                  Permanently delete your partner account and all associated data. This action cannot be undone.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center gap-2 text-status-error border-status-error hover:bg-status-error hover:text-white"
              >
                <Trash2 className="w-4 h-4" />
                Delete Account
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Regenerate Keys Modal */}
      <Modal
        isOpen={showRegenerateModal}
        onClose={() => setShowRegenerateModal(false)}
        title="Regenerate All API Keys"
        description="Are you sure you want to regenerate all API keys?"
      >
        <div className="space-y-4">
          <div className="p-4 bg-status-warning-subtle border border-status-warning/20 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-fg">Warning</p>
                <p className="text-body-sm text-fg-muted">
                  All existing API keys will be invalidated immediately. Your integrations will stop working
                  until you update them with the new keys.
                </p>
              </div>
            </div>
          </div>
        </div>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowRegenerateModal(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleRegenerateKeys}
            className="flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Regenerate All Keys
          </Button>
        </ModalFooter>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false)
          setDeleteConfirmation('')
        }}
        title="Delete Partner Account"
        description="This action is permanent and cannot be undone."
      >
        <div className="space-y-4">
          <div className="p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-fg">Permanent Deletion</p>
                <p className="text-body-sm text-fg-muted">
                  This will permanently delete your partner account, including all API keys, webhooks,
                  team members, and historical data. This action cannot be reversed.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">
              Type <strong>{formData.companyName}</strong> to confirm
            </label>
            <Input
              value={deleteConfirmation}
              onChange={(e) => setDeleteConfirmation(e.target.value)}
              placeholder="Enter company name"
            />
          </div>
        </div>
        <ModalFooter>
          <Button
            variant="secondary"
            onClick={() => {
              setShowDeleteModal(false)
              setDeleteConfirmation('')
            }}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleDeleteAccount}
            disabled={deleteConfirmation !== formData.companyName}
            className="flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
