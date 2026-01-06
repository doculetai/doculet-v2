'use client'

/**
 * Create Application Modal Component
 *
 * Modal for creating a new university application following DDD/CA patterns.
 */

import { useState, useEffect } from 'react'
import { Modal, ModalFooter, Button } from '@/interface/components/ui'
import {
  useCreateApplication,
  usePrograms,
  useUniversitySearch,
} from '@/lib/react-query/hooks'
import { AlertCircle } from 'lucide-react'

interface CreateApplicationModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

const intakeSeasons = [
  { value: 'fall', label: 'Fall' },
  { value: 'spring', label: 'Spring' },
  { value: 'summer', label: 'Summer' },
  { value: 'winter', label: 'Winter' },
]

const currentYear = new Date().getFullYear()
const years = Array.from({ length: 6 }, (_, i) => currentYear - 1 + i)

export function CreateApplicationModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateApplicationModalProps) {
  const [universityId, setUniversityId] = useState('')
  const [programId, setProgramId] = useState('')
  const [intakeSeason, setIntakeSeason] = useState('fall')
  const [intakeYear, setIntakeYear] = useState(currentYear)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const createApplication = useCreateApplication()
  const { data: universitiesData } = useUniversitySearch('', undefined, 1, 100)
  const { data: programsData } = usePrograms(
    universityId ? { universityId } : undefined,
    1,
    100
  )

  useEffect(() => {
    // Reset program when university changes
    if (universityId) {
      setProgramId('')
    }
  }, [universityId])

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!universityId) {
      newErrors.universityId = 'Please select a university'
    }
    if (!programId) {
      newErrors.programId = 'Please select a program'
    }
    if (!intakeSeason) {
      newErrors.intakeSeason = 'Please select an intake season'
    }
    if (!intakeYear) {
      newErrors.intakeYear = 'Please select an intake year'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    try {
      await createApplication.mutateAsync({
        universityId,
        programId,
        intakeSeason,
        intakeYear,
      })
      handleClose()
      onSuccess?.()
    } catch (error) {
      console.error('Failed to create application:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Failed to create application',
      })
    }
  }

  const handleClose = () => {
    if (!createApplication.isPending) {
      setUniversityId('')
      setProgramId('')
      setIntakeSeason('fall')
      setIntakeYear(currentYear)
      setErrors({})
      onClose()
    }
  }

  const universities = universitiesData?.items || []
  const programs = programsData?.items || []

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Create New Application"
      size="lg"
    >
      <div className="space-y-6">
        {/* University Selection */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            University <span className="text-status-error">*</span>
          </label>
          <select
            value={universityId}
            onChange={(e) => {
              setUniversityId(e.target.value)
              setErrors((prev) => ({ ...prev, universityId: '' }))
            }}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
          >
            <option value="">Select a university</option>
            {universities.map((university) => (
              <option key={university.unitid} value={university.unitid}>
                {university.name}
              </option>
            ))}
          </select>
          {errors.universityId && (
            <p className="text-body-xs text-status-error mt-1">
              {errors.universityId}
            </p>
          )}
        </div>

        {/* Program Selection */}
        <div>
          <label className="block text-label-sm text-fg mb-2">
            Program <span className="text-status-error">*</span>
          </label>
          <select
            value={programId}
            onChange={(e) => {
              setProgramId(e.target.value)
              setErrors((prev) => ({ ...prev, programId: '' }))
            }}
            disabled={!universityId}
            className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="">
              {universityId
                ? 'Select a program'
                : 'Please select a university first'}
            </option>
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                {program.name} ({program.code})
              </option>
            ))}
          </select>
          {errors.programId && (
            <p className="text-body-xs text-status-error mt-1">
              {errors.programId}
            </p>
          )}
        </div>

        {/* Intake Season and Year */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-label-sm text-fg mb-2">
              Intake Season <span className="text-status-error">*</span>
            </label>
            <select
              value={intakeSeason}
              onChange={(e) => {
                setIntakeSeason(e.target.value)
                setErrors((prev) => ({ ...prev, intakeSeason: '' }))
              }}
              className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
            >
              {intakeSeasons.map((season) => (
                <option key={season.value} value={season.value}>
                  {season.label}
                </option>
              ))}
            </select>
            {errors.intakeSeason && (
              <p className="text-body-xs text-status-error mt-1">
                {errors.intakeSeason}
              </p>
            )}
          </div>

          <div>
            <label className="block text-label-sm text-fg mb-2">
              Intake Year <span className="text-status-error">*</span>
            </label>
            <select
              value={intakeYear}
              onChange={(e) => {
                setIntakeYear(parseInt(e.target.value, 10))
                setErrors((prev) => ({ ...prev, intakeYear: '' }))
              }}
              className="w-full px-4 py-2.5 bg-surface border border-border-light rounded-lg text-fg placeholder:text-fg-placeholder focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand transition-colors"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            {errors.intakeYear && (
              <p className="text-body-xs text-status-error mt-1">
                {errors.intakeYear}
              </p>
            )}
          </div>
        </div>

        {/* Error Display */}
        {createApplication.isError && (
          <div className="flex items-start gap-3 p-4 bg-status-error-subtle border border-status-error/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-body-sm text-status-error font-medium mb-1">
                Creation Failed
              </p>
              <p className="text-body-xs text-status-error">
                {createApplication.error?.message ||
                  errors.submit ||
                  'An error occurred while creating the application'}
              </p>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button
          variant="outline"
          onClick={handleClose}
          disabled={createApplication.isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmit}
          disabled={
            createApplication.isPending ||
            !universityId ||
            !programId ||
            !intakeSeason ||
            !intakeYear
          }
          loading={createApplication.isPending}
        >
          Create Application
        </Button>
      </ModalFooter>
    </Modal>
  )
}

