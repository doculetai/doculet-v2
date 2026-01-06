'use client'

/**
 * Create Program Modal Component
 *
 * Modal for creating a new university program following DDD/CA patterns.
 */

import { useState } from 'react'
import { Modal, ModalFooter, Button, Input } from '@/interface/components/ui'
import { useCreateProgram } from '@/lib/react-query/hooks'
import { AlertCircle } from 'lucide-react'

interface CreateProgramModalProps {
  isOpen: boolean
  onClose: () => void
  universityId: string
  onSuccess?: () => void
}

const programTypes = [
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'masters', label: 'Masters' },
  { value: 'phd', label: 'PhD' },
  { value: 'diploma', label: 'Diploma' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'professional', label: 'Professional' },
]

export function CreateProgramModal({
  isOpen,
  onClose,
  universityId,
  onSuccess,
}: CreateProgramModalProps) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [type, setType] = useState('undergraduate')
  const [department, setDepartment] = useState('')
  const [tuitionKobo, setTuitionKobo] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const createProgram = useCreateProgram()

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!name.trim()) {
      newErrors.name = 'Program name is required'
    }
    if (!code.trim()) {
      newErrors.code = 'Program code is required'
    }
    if (!type) {
      newErrors.type = 'Program type is required'
    }
    if (!department.trim()) {
      newErrors.department = 'Department is required'
    }
    if (tuitionKobo) {
      const tuition = parseInt(tuitionKobo, 10)
      if (isNaN(tuition) || tuition < 0) {
        newErrors.tuitionKobo = 'Tuition must be a positive number'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    try {
      await createProgram.mutateAsync({
        universityId,
        name: name.trim(),
        code: code.trim(),
        type: type as any,
        department: department.trim(),
        funding: {
          tuitionKobo: tuitionKobo ? parseInt(tuitionKobo, 10) : 0,
          currency: 'NGN',
          scholarshipsAvailable: false,
          financialAidAvailable: false,
        },
        intakes: [],
        description: description.trim() || undefined,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to create program:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to create program',
      })
    }
  }

  const handleClose = () => {
    if (!createProgram.isPending) {
      setName('')
      setCode('')
      setType('undergraduate')
      setDepartment('')
      setTuitionKobo('')
      setDescription('')
      setErrors({})
      onClose()
    }
  }

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Create Program"
      size="lg"
    >
      <div className="space-y-6">
        {/* Program Name */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Program Name <span className="text-status-error">*</span>
          </label>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setErrors((prev) => ({ ...prev, name: '' }))
            }}
            placeholder="e.g., Computer Science"
            error={errors.name}
          />
        </div>

        {/* Program Code */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Program Code <span className="text-status-error">*</span>
          </label>
          <Input
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase())
              setErrors((prev) => ({ ...prev, code: '' }))
            }}
            placeholder="e.g., CS101"
            error={errors.code}
          />
        </div>

        {/* Program Type and Department */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-label-sm text-fg mb-2">
              Program Type <span className="text-status-error">*</span>
            </label>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value)
                setErrors((prev) => ({ ...prev, type: '' }))
              }}
              className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
            >
              {programTypes.map((pt) => (
                <option key={pt.value} value={pt.value}>
                  {pt.label}
                </option>
              ))}
            </select>
            {errors.type && (
              <p className="text-body-xs text-status-error mt-1">{errors.type}</p>
            )}
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-2">
              Department <span className="text-status-error">*</span>
            </label>
            <Input
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value)
                setErrors((prev) => ({ ...prev, department: '' }))
              }}
              placeholder="e.g., Computer Science"
              error={errors.department}
            />
          </div>
        </div>

        {/* Tuition */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Tuition (Kobo)
          </label>
          <Input
            type="number"
            value={tuitionKobo}
            onChange={(e) => {
              setTuitionKobo(e.target.value.replace(/\D/g, ''))
              setErrors((prev) => ({ ...prev, tuitionKobo: '' }))
            }}
            placeholder="500000"
            min={0}
            error={errors.tuitionKobo}
            description="Tuition in kobo (e.g., 500000 = NGN 5,000)"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Program description..."
            rows={4}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors resize-none"
          />
        </div>

        {/* Error Display */}
        {createProgram.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Creation Failed
              </p>
              <p className="text-body-xs text-status-error">
                {createProgram.error?.message ||
                  errors.submit ||
                  'An error occurred while creating the program'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={createProgram.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={
            createProgram.isPending ||
            !name.trim() ||
            !code.trim() ||
            !type ||
            !department.trim()
          }
          loading={createProgram.isPending}
        >
          Create Program
        </Button>
      </ModalFooter>
    </Modal>
  )
}

