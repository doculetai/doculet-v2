'use client'

/**
 * Sponsor Profile Page
 *
 * Profile management for sponsors with company information.
 */

import { useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardHeader, CardContent, Input, Badge } from '@/interface/components/ui'
import { useIdentityVerificationStatus } from '@/lib/react-query/hooks/identity'
import {
  User,
  Building2,
  Mail,
  Phone,
  Shield,
  CheckCircle2,
  Save,
  Loader2,
} from 'lucide-react'

// ============================================================================
// Main Component
// ============================================================================

export default function SponsorProfilePage() {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState({
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    phone: '+234 812 345 6789',
    companyName: 'Dangote Foundation',
  })

  const { data: verificationStatus } = useIdentityVerificationStatus()
  const isVerified = verificationStatus?.status === 'completed'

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
          <p className="text-body-md text-fg-muted">Manage your sponsor profile information</p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)} className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Edit Profile
          </Button>
        )}
      </div>

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-heading-md font-semibold text-fg">Personal Information</h2>
            {isVerified && (
              <Badge variant="success" className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">First Name</label>
              {isEditing ? (
                <Input
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  disabled={isSaving}
                />
              ) : (
                <p className="text-body-md text-fg">{formData.firstName}</p>
              )}
            </div>
            <div>
              <label className="block text-body-sm font-medium text-fg mb-2">Last Name</label>
              {isEditing ? (
                <Input
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  disabled={isSaving}
                />
              ) : (
                <p className="text-body-md text-fg">{formData.lastName}</p>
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
          </div>
        </CardContent>
      </Card>

      {/* Company Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand" />
            <h2 className="text-heading-md font-semibold text-fg">Company Information</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div>
            <label className="block text-body-sm font-medium text-fg mb-2">Company Name</label>
            {isEditing ? (
              <Input
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                disabled={isSaving}
              />
            ) : (
              <p className="text-body-md text-fg">{formData.companyName}</p>
            )}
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
              <span className="text-body-sm font-medium text-fg">Identity Verification</span>
              {isVerified ? (
                <Badge variant="success">Verified</Badge>
              ) : (
                <Badge variant="secondary">Pending</Badge>
              )}
            </div>
            {!isVerified && (
              <Link href="/sponsor/kyc">
                <Button variant="outline" className="w-full">
                  Complete Verification
                </Button>
              </Link>
            )}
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

