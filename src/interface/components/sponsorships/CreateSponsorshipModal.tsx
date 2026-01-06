'use client'

/**
 * Create Sponsorship Modal Component
 *
 * Modal for creating a new sponsorship following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button, Input } from '@/interface/components/ui'
import { useCreateSponsorship } from '@/lib/react-query/hooks'
import { AlertCircle } from 'lucide-react'

interface CreateSponsorshipModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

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

const commitmentPeriods = [
  { value: 'one_time', label: 'One Time' },
  { value: 'per_month', label: 'Per Month' },
  { value: 'per_semester', label: 'Per Semester' },
  { value: 'per_year', label: 'Per Year' },
  { value: 'total', label: 'Total' },
]

export function CreateSponsorshipModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateSponsorshipModalProps) {
  const [studentId, setStudentId] = useState('')
  const [relationship, setRelationship] = useState('parent')
  const [hasCommitment, setHasCommitment] = useState(false)
  const [commitmentAmount, setCommitmentAmount] = useState('')
  const [commitmentPeriod, setCommitmentPeriod] = useState('per_month')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const createSponsorship = useCreateSponsorship()

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!studentId.trim()) {
      newErrors.studentId = 'Student ID is required'
    } else if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId)) {
      newErrors.studentId = 'Invalid student ID format'
    }

    if (!relationship) {
      newErrors.relationship = 'Relationship is required'
    }

    if (hasCommitment) {
      if (!commitmentAmount.trim()) {
        newErrors.commitmentAmount = 'Commitment amount is required'
      } else {
        const amount = parseInt(commitmentAmount, 10)
        if (isNaN(amount) || amount <= 0) {
          newErrors.commitmentAmount = 'Amount must be a positive number'
        }
      }
      if (!commitmentPeriod) {
        newErrors.commitmentPeriod = 'Commitment period is required'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    try {
      await createSponsorship.mutateAsync({
        studentId: studentId.trim(),
        relationship: relationship as any,
        commitment: hasCommitment
          ? {
              amountCents: parseInt(commitmentAmount, 10),
              currency: 'NGN' as const,
              period: commitmentPeriod as any,
            }
          : undefined,
        notes: notes.trim() || undefined,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to create sponsorship:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to create sponsorship',
      })
    }
  }

  const handleClose = () => {
    if (!createSponsorship.isPending) {
      setStudentId('')
      setRelationship('parent')
      setHasCommitment(false)
      setCommitmentAmount('')
      setCommitmentPeriod('per_month')
      setNotes('')
      setErrors({})
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Create Sponsorship"
      size="md"
    >
      <div className="space-y-6">
        {/* Student ID */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Student ID <span className="text-status-error">*</span>
          </label>
          <Input
            type="text"
            value={studentId}
            onChange={(e) => {
              setStudentId(e.target.value)
              setErrors((prev) => ({ ...prev, studentId: '' }))
            }}
            placeholder="Enter student UUID"
            error={errors.studentId}
            description="The UUID of the student to sponsor"
          />
        </div>

        {/* Relationship */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Relationship <span className="text-status-error">*</span>
          </label>
          <select
            value={relationship}
            onChange={(e) => {
              setRelationship(e.target.value)
              setErrors((prev) => ({ ...prev, relationship: '' }))
            }}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
          >
            {relationships.map((rel) => (
              <option key={rel.value} value={rel.value}>
                {rel.label}
              </option>
            ))}
          </select>
          {errors.relationship && (
            <p className="text-body-xs text-status-error mt-1">
              {errors.relationship}
            </p>
          )}
        </div>

        {/* Commitment Toggle */}
        <div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={hasCommitment}
              onChange={(e) => setHasCommitment(e.target.checked)}
              className="w-5 h-5 rounded border-border-light text-brand focus:ring-brand/20"
            />
            <span className="text-label-sm text-fg">
              Set Financial Commitment (Optional)
            </span>
          </label>
        </div>

        {/* Commitment Details */}
        {hasCommitment && (
          <div className="space-y-4 p-4 bg-surface-tertiary rounded-lg">
            <div>
              <label className="block text-label-sm text-fg mb-2">
                Commitment Amount (Kobo) <span className="text-status-error">*</span>
              </label>
              <Input
                type="number"
                value={commitmentAmount}
                onChange={(e) => {
                  setCommitmentAmount(e.target.value.replace(/\D/g, ''))
                  setErrors((prev) => ({ ...prev, commitmentAmount: '' }))
                }}
                placeholder="500000"
                min={1}
                error={errors.commitmentAmount}
                description="Amount in kobo (e.g., 500000 = NGN 5,000)"
              />
            </div>

            <div>
              <label className="block text-label-sm text-fg mb-2">
                Commitment Period <span className="text-status-error">*</span>
              </label>
              <select
                value={commitmentPeriod}
                onChange={(e) => {
                  setCommitmentPeriod(e.target.value)
                  setErrors((prev) => ({ ...prev, commitmentPeriod: '' }))
                }}
                className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
              >
                {commitmentPeriods.map((period) => (
                  <option key={period.value} value={period.value}>
                    {period.label}
                  </option>
                ))}
              </select>
              {errors.commitmentPeriod && (
                <p className="text-body-xs text-status-error mt-1">
                  {errors.commitmentPeriod}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Notes (Optional) */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Notes (Optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add any additional notes about this sponsorship..."
            rows={3}
            maxLength={1000}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
          <p className="text-body-xs text-fg-muted mt-1">
            {notes.length}/1000 characters
          </p>
        </div>

        {/* Error Display */}
        {createSponsorship.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Creation Failed
              </p>
              <p className="text-body-xs text-status-error">
                {createSponsorship.error?.message ||
                  errors.submit ||
                  'An error occurred while creating the sponsorship'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={createSponsorship.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={
            createSponsorship.isPending ||
            !studentId.trim() ||
            !relationship ||
            (hasCommitment && (!commitmentAmount.trim() || !commitmentPeriod))
          }
          loading={createSponsorship.isPending}
        >
          Create Sponsorship
        </Button>
      </ModalFooter>
    </Modal>
  )
}

