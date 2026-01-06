'use client'

/**
 * Create Invitation Modal Component
 *
 * Modal for creating a new sponsorship invitation following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button, Input } from '@/interface/components/ui'
import { useCreateInvitation } from '@/lib/react-query/hooks'
import { AlertCircle } from 'lucide-react'

interface CreateInvitationModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function CreateInvitationModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateInvitationModalProps) {
  const [sponsorName, setSponsorName] = useState('')
  const [sponsorEmail, setSponsorEmail] = useState('')
  const [relationship, setRelationship] = useState('')
  const [message, setMessage] = useState('')
  const [expiresInDays, setExpiresInDays] = useState('14')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const createInvitation = useCreateInvitation()

  const relationships = [
    { value: 'parent', label: 'Parent' },
    { value: 'grandparent', label: 'Grandparent' },
    { value: 'sibling', label: 'Sibling' },
    { value: 'uncle_aunt', label: 'Uncle/Aunt' },
    { value: 'cousin', label: 'Cousin' },
    { value: 'family_friend', label: 'Family Friend' },
    { value: 'organization', label: 'Organization' },
    { value: 'other', label: 'Other' },
  ]

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!sponsorName.trim()) {
      newErrors.sponsorName = 'Sponsor name is required'
    }
    if (!sponsorEmail.trim()) {
      newErrors.sponsorEmail = 'Sponsor email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sponsorEmail)) {
      newErrors.sponsorEmail = 'Invalid email format'
    }
    if (expiresInDays) {
      const days = parseInt(expiresInDays, 10)
      if (isNaN(days) || days < 1 || days > 90) {
        newErrors.expiresInDays = 'Expiry must be between 1 and 90 days'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    try {
      await createInvitation.mutateAsync({
        sponsorName: sponsorName.trim(),
        sponsorEmail: sponsorEmail.trim(),
        relationship: relationship || undefined,
        message: message.trim() || undefined,
        expiresInDays: expiresInDays ? parseInt(expiresInDays, 10) : undefined,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to create invitation:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to create invitation',
      })
    }
  }

  const handleClose = () => {
    if (!createInvitation.isPending) {
      setSponsorName('')
      setSponsorEmail('')
      setRelationship('')
      setMessage('')
      setExpiresInDays('14')
      setErrors({})
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Invite Sponsor"
      size="md"
    >
      <div className="space-y-6">
        {/* Sponsor Name */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Sponsor Name <span className="text-status-error">*</span>
          </label>
          <Input
            value={sponsorName}
            onChange={(e) => {
              setSponsorName(e.target.value)
              setErrors((prev) => ({ ...prev, sponsorName: '' }))
            }}
            placeholder="John Doe"
            error={errors.sponsorName}
          />
        </div>

        {/* Sponsor Email */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Sponsor Email <span className="text-status-error">*</span>
          </label>
          <Input
            type="email"
            value={sponsorEmail}
            onChange={(e) => {
              setSponsorEmail(e.target.value)
              setErrors((prev) => ({ ...prev, sponsorEmail: '' }))
            }}
            placeholder="sponsor@example.com"
            error={errors.sponsorEmail}
          />
        </div>

        {/* Relationship */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Relationship
          </label>
          <select
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
          >
            <option value="">Select relationship (optional)</option>
            {relationships.map((rel) => (
              <option key={rel.value} value={rel.value}>
                {rel.label}
              </option>
            ))}
          </select>
        </div>

        {/* Message */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Personal Message (Optional)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Add a personal message to include in the invitation..."
            rows={4}
            maxLength={1000}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
          <p className="text-body-xs text-fg-muted mt-1">
            {message.length}/1000 characters
          </p>
        </div>

        {/* Expiry Days */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Expires In (Days)
          </label>
          <Input
            type="number"
            value={expiresInDays}
            onChange={(e) => {
              setExpiresInDays(e.target.value.replace(/\D/g, ''))
              setErrors((prev) => ({ ...prev, expiresInDays: '' }))
            }}
            placeholder="14"
            min={1}
            max={90}
            error={errors.expiresInDays}
            description="Number of days until the invitation expires (1-90, default: 14)"
          />
        </div>

        {/* Error Display */}
        {createInvitation.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Creation Failed
              </p>
              <p className="text-body-xs text-status-error">
                {createInvitation.error?.message ||
                  errors.submit ||
                  'An error occurred while creating the invitation'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={createInvitation.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={
            createInvitation.isPending ||
            !sponsorName.trim() ||
            !sponsorEmail.trim()
          }
          loading={createInvitation.isPending}
        >
          Send Invitation
        </Button>
      </ModalFooter>
    </Modal>
  )
}

