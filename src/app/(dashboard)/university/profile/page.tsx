'use client'

/**
 * University Profile Page
 *
 * Profile management for universities with institution information.
 */

import { useState } from 'react'
import { Button, Card, CardHeader, CardContent, Input, Badge } from '@/interface/components/ui'
import {
  Building2,
  Mail,
  Phone,
  Globe,
  Shield,
  CheckCircle2,
  Save,
  Loader2,
} from 'lucide-react'
// cn is imported but not used - keeping for potential future use

// ============================================================================
// Main Component
// ============================================================================

export default function UniversityProfilePage() {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState({
    institutionName: 'University of Lagos',
    email: 'admin@unilag.edu.ng',
    phone: '+234 812 345 6789',
    website: 'https://unilag.edu.ng',
    address: 'Akoka, Yaba, Lagos State',
  })

  const handleSave = async () => {
    setIsSaving(true)
    // TODO: Implement API call to update profile
    await new Promise((resolve) => setTimeout(resolve, 1000))
    setIsSaving(false)
    setIsEditing(false)
  }

  const handleCancel = () => {
    setIsEditing(false)
    // Reset form data
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Profile</h1>
          <p className="text-body-md text-fg-muted">Manage your university profile information</p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)} className="flex items-center gap-2">
            <Building2 className="w-4 h-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Institution Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand" />
            <h2 className="text-heading-md font-semibold text-fg">Institution Information</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">
                Institution Name
              </label>
              {isEditing ? (
                <Input
                  value={formData.institutionName}
                  onChange={(e) => setFormData({ ...formData, institutionName: e.target.value })}
                  disabled={isSaving}
                />
              ) : (
                <p className="text-body-md text-fg">{formData.institutionName}</p>
              )}
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Email</label>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-fg-muted" />
                <p className="text-body-md text-fg">{formData.email}</p>
              </div>
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Phone</label>
              {isEditing ? (
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={isSaving}
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-fg-muted" />
                  <p className="text-body-md text-fg">{formData.phone}</p>
                </div>
              )}
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Website</label>
              {isEditing ? (
                <Input
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  disabled={isSaving}
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-fg-muted" />
                  <a
                    href={formData.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-body-md text-brand hover:text-brand-hover"
                  >
                    {formData.website}
                  </a>
                </div>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-body-sm font-medium text-fg mb-2">Address</label>
              {isEditing ? (
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  disabled={isSaving}
                />
              ) : (
                <p className="text-body-md text-fg">{formData.address}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verification Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-brand" />
            <h2 className="text-heading-md font-semibold text-fg">Verification Status</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-surface-tertiary rounded-lg">
              <span className="text-body-sm font-medium text-fg">Institution Verification</span>
              <Badge variant="success" className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      {isEditing && (
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isSaving}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 flex items-center justify-center gap-2"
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
      )}
    </div>
  )
}

