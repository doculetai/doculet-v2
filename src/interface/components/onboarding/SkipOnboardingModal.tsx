'use client'

/**
 * SkipOnboardingModal Component
 *
 * Confirmation modal for skipping onboarding with:
 * - Warning message explaining what user will miss
 * - Three actions: Continue Setup, Remind Me Later, Skip Anyway
 * - Professional corporate styling
 * - Accessible with focus trap (via Modal component)
 */

import { Modal, ModalFooter } from '@/interface/components/ui/Modal'
import { Button } from '@/interface/components/ui/Button'

// ============================================================================
// Types
// ============================================================================

export interface SkipOnboardingModalProps {
  /** Whether the modal is open */
  open: boolean
  /** Callback to close the modal (Continue Setup) */
  onClose: () => void
  /** Callback when user confirms skipping (Skip Anyway) */
  onConfirm: () => void
  /** Callback when user wants to be reminded later */
  onRemindLater: () => void
}

// ============================================================================
// Warning Icon Component
// ============================================================================

function WarningIcon() {
  return (
    <svg
      className="h-12 w-12 text-warning"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
      />
    </svg>
  )
}

// ============================================================================
// Benefits List
// ============================================================================

const benefits = [
  'Complete identity verification for full platform access',
  'Set up your professional profile for document signing',
  'Configure organization settings for your team',
  'Create your first document to get started',
]

// ============================================================================
// SkipOnboardingModal Component
// ============================================================================

export function SkipOnboardingModal({
  open,
  onClose,
  onConfirm,
  onRemindLater,
}: SkipOnboardingModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Skip Onboarding?"
      closeOnBackdropClick={false}
      closeOnEscape={true}
      showCloseButton={false}
    >
      <div className="space-y-6">
        {/* Warning section */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-warning/10 mb-4">
            <WarningIcon />
          </div>
          <p className="text-body-md text-fg">
            You&apos;re about to skip the onboarding process.
          </p>
          <p className="text-body-sm text-fg-muted mt-2">
            Completing onboarding helps you get the most out of Doculet and ensures your account is fully set up.
          </p>
        </div>

        {/* What you'll miss section */}
        <div className="rounded-lg bg-surface-secondary p-4">
          <h4 className="text-label-md text-fg font-medium mb-3">
            By skipping, you&apos;ll miss:
          </h4>
          <ul className="space-y-2">
            {benefits.map((benefit, index) => (
              <li
                key={index}
                className="flex items-start gap-2 text-body-sm text-fg-muted"
              >
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-fg-muted flex-shrink-0" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        {/* Note about returning */}
        <p className="text-body-sm text-fg-muted text-center">
          You can always complete these steps later from your account settings.
        </p>

        {/* Actions */}
        <ModalFooter className="flex-col sm:flex-row gap-3">
          <Button
            variant="primary"
            onClick={onClose}
            className="w-full sm:w-auto order-1 sm:order-3"
          >
            Continue Setup
          </Button>
          <Button
            variant="secondary"
            onClick={onRemindLater}
            className="w-full sm:w-auto order-2"
          >
            Remind Me Later
          </Button>
          <Button
            variant="ghost"
            onClick={onConfirm}
            className="w-full sm:w-auto order-3 sm:order-1 text-fg-muted hover:text-danger"
          >
            Skip Anyway
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  )
}

export default SkipOnboardingModal
