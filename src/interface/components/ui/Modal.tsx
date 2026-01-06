'use client'

/**
 * Modal Component
 *
 * Accessible dialog component with backdrop, focus trapping, and escape key handling.
 * Supports both onClose and onOpenChange patterns for flexibility.
 */

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
  type KeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'

import type { OverlayProps, Size } from './types'
import { useAuth, type UserRole } from '@/hooks/useAuth'

/**
 * Modal size configurations
 */
const sizeClasses: Record<Size | 'full', string> = {
  xs: 'max-w-xs',
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-[calc(100vw-2rem)] max-h-[calc(100vh-2rem)]',
}

/**
 * Modal props
 */
export interface ModalProps extends OverlayProps {
  /** Modal size */
  size?: Size | 'full'
  /** Modal title */
  title?: string
  /** Modal description */
  description?: string
  /** Whether clicking backdrop closes modal */
  closeOnBackdropClick?: boolean
  /** Whether pressing Escape closes modal */
  closeOnEscape?: boolean
  /** Show close button */
  showCloseButton?: boolean
  /** Custom class for modal container */
  className?: string
  /** Modal content */
  children?: ReactNode
  /** Alias for open (backward compatibility) */
  isOpen?: boolean
  /** Require authentication to view modal */
  requireAuth?: boolean
  /** Required role(s) to view modal */
  requiredRole?: UserRole[]
}

/**
 * Close icon component
 */
function CloseIcon() {
  return (
    <svg
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

/**
 * Modal component
 */
export const Modal = forwardRef<HTMLDivElement, ModalProps>(function Modal(
  {
    open,
    isOpen,
    onClose,
    onOpenChange,
    size = 'md',
    title,
    description,
    closeOnBackdropClick = true,
    closeOnEscape = true,
    showCloseButton = true,
    className = '',
    children,
    requireAuth = false,
    requiredRole,
  },
  ref
) {
  const modalRef = useRef<HTMLDivElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)
  const { user, loading } = useAuth()

  // Support both open and isOpen props for backward compatibility
  const isModalOpen = open ?? isOpen ?? false

  // Check authentication if required
  const isAuthorized = !requireAuth || (user && (!requiredRole || (user.role && requiredRole.includes(user.role))))

  /**
   * Handle close - supports both onClose and onOpenChange patterns
   */
  const handleClose = useCallback(() => {
    onClose?.()
    onOpenChange?.(false)
  }, [onClose, onOpenChange])

  /**
   * Handle keyboard events
   */
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (closeOnEscape && event.key === 'Escape') {
        event.preventDefault()
        handleClose()
      }
    },
    [closeOnEscape, handleClose]
  )

  /**
   * Handle backdrop click
   */
  const handleBackdropClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (closeOnBackdropClick && event.target === event.currentTarget) {
        handleClose()
      }
    },
    [closeOnBackdropClick, handleClose]
  )

  /**
   * Focus trap and body scroll lock
   */
  useEffect(() => {
    if (isModalOpen) {
      // Store current active element
      previousActiveElement.current = document.activeElement as HTMLElement

      // Lock body scroll
      document.body.style.overflow = 'hidden'

      // Focus the modal
      modalRef.current?.focus()

      return () => {
        // Restore body scroll
        document.body.style.overflow = ''

        // Restore focus to previous element
        previousActiveElement.current?.focus()
      }
    }
    return undefined
  }, [isModalOpen])

  // Don't render if not open
  if (!isModalOpen) return null

  // Don't render if auth required and not authorized
  if (requireAuth && !loading && !isAuthorized) {
    return null
  }

  // Use portal to render at document body level
  return createPortal(
    <div
      className="fixed inset-0 z-modal flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      aria-describedby={description ? 'modal-description' : undefined}
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={handleBackdropClick}
        aria-hidden="true"
      />

      {/* Modal content */}
      <div
        ref={(node) => {
          // Handle both refs
          if (typeof ref === 'function') {
            ref(node)
          } else if (ref) {
            ref.current = node
          }
          modalRef.current = node
        }}
        className={[
          'relative w-full',
          sizeClasses[size],
          'bg-surface rounded-lg shadow-modal',
          'animate-scale-in',
          'outline-none',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        tabIndex={-1}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between p-4 border-b border-border-light">
            <div className="flex-1">
              {title && (
                <h2
                  id="modal-title"
                  className="text-heading-md text-fg"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id="modal-description"
                  className="mt-1 text-body-sm text-fg-muted"
                >
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                className="ml-4 p-1 text-fg-muted hover:text-fg rounded-md hover:bg-surface-hover transition-colors focus-ring"
                onClick={handleClose}
                aria-label="Close modal"
              >
                <CloseIcon />
              </button>
            )}
          </div>
        )}

        {/* Content */}
        <div className="p-4">{children}</div>
      </div>
    </div>,
    document.body
  )
})

/**
 * Modal footer component for action buttons
 */
export function ModalFooter({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={[
        'flex items-center justify-end gap-3',
        'pt-4 mt-4 border-t border-border-light',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  )
}

export default Modal
