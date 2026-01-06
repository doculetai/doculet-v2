'use client'

/**
 * Toast Notification System
 *
 * A flexible toast notification component with:
 * - Multiple variants (success, error, warning, info)
 * - Automatic dismissal with configurable duration
 * - Manual dismiss with close button
 * - Stacked notifications
 * - Smooth animations
 * - Accessible (ARIA announcements)
 */

import {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

// ============================================================================
// Types
// ============================================================================

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastData {
  id: string
  title: string
  description?: string
  variant: ToastVariant
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
}

interface ToastContextValue {
  toasts: ToastData[]
  addToast: (toast: Omit<ToastData, 'id'>) => string
  removeToast: (id: string) => void
  clearToasts: () => void
}

// ============================================================================
// Context
// ============================================================================

const ToastContext = createContext<ToastContextValue | null>(null)

// ============================================================================
// Hook
// ============================================================================

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }

  const toast = useCallback(
    (options: Omit<ToastData, 'id'>) => {
      return context.addToast(options)
    },
    [context]
  )

  const success = useCallback(
    (title: string, description?: string) => {
      return context.addToast({ title, description, variant: 'success' })
    },
    [context]
  )

  const error = useCallback(
    (title: string, description?: string) => {
      return context.addToast({ title, description, variant: 'error', duration: 6000 })
    },
    [context]
  )

  const warning = useCallback(
    (title: string, description?: string) => {
      return context.addToast({ title, description, variant: 'warning' })
    },
    [context]
  )

  const info = useCallback(
    (title: string, description?: string) => {
      return context.addToast({ title, description, variant: 'info' })
    },
    [context]
  )

  return {
    toast,
    success,
    error,
    warning,
    info,
    dismiss: context.removeToast,
    dismissAll: context.clearToasts,
  }
}

// ============================================================================
// Provider
// ============================================================================

interface ToastProviderProps {
  children: ReactNode
  maxToasts?: number
  defaultDuration?: number
}

export function ToastProvider({
  children,
  maxToasts = 5,
  defaultDuration = 4000,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastData[]>([])
  const [isMounted, setIsMounted] = useState(false)

  // Set mounted after hydration to avoid SSR mismatch
  useEffect(() => {
    setIsMounted(true)
  }, [])

  const addToast = useCallback(
    (toast: Omit<ToastData, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
      const newToast: ToastData = {
        ...toast,
        id,
        duration: toast.duration ?? defaultDuration,
      }

      setToasts((prev) => {
        const updated = [newToast, ...prev]
        // Keep only maxToasts
        return updated.slice(0, maxToasts)
      })

      return id
    },
    [defaultDuration, maxToasts]
  )

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const clearToasts = useCallback(() => {
    setToasts([])
  }, [])

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, clearToasts }}>
      {children}
      {isMounted &&
        createPortal(
          <ToastContainer toasts={toasts} onDismiss={removeToast} />,
          document.body
        )}
    </ToastContext.Provider>
  )
}

// ============================================================================
// Toast Container
// ============================================================================

interface ToastContainerProps {
  toasts: ToastData[]
  onDismiss: (id: string) => void
}

function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      className="fixed bottom-0 right-0 z-[9999] p-4 flex flex-col gap-2 pointer-events-none max-w-md w-full sm:max-w-sm"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((toast, index) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onDismiss={() => onDismiss(toast.id)}
          index={index}
        />
      ))}
    </div>
  )
}

// ============================================================================
// Toast Item
// ============================================================================

interface ToastItemProps {
  toast: ToastData
  onDismiss: () => void
  index: number
}

function ToastItem({ toast, onDismiss, index }: ToastItemProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const handleDismiss = useCallback(() => {
    setIsLeaving(true)
    setTimeout(() => {
      onDismiss()
    }, 200)
  }, [onDismiss])

  // Enter animation
  useEffect(() => {
    const enterTimer = setTimeout(() => setIsVisible(true), 10)
    return () => clearTimeout(enterTimer)
  }, [])

  // Auto dismiss
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      timerRef.current = setTimeout(() => {
        handleDismiss()
      }, toast.duration)

      return () => {
        if (timerRef.current) clearTimeout(timerRef.current)
      }
    }
    return undefined
  }, [toast.duration, handleDismiss])

  const variantStyles: Record<ToastVariant, { bg: string; icon: ReactNode; border: string }> = {
    success: {
      bg: 'bg-success/10',
      border: 'border-success/20',
      icon: <SuccessIcon className="w-5 h-5 text-success" />,
    },
    error: {
      bg: 'bg-danger/10',
      border: 'border-danger/20',
      icon: <ErrorIcon className="w-5 h-5 text-danger" />,
    },
    warning: {
      bg: 'bg-warning/10',
      border: 'border-warning/20',
      icon: <WarningIcon className="w-5 h-5 text-warning" />,
    },
    info: {
      bg: 'bg-brand/10',
      border: 'border-brand/20',
      icon: <InfoIcon className="w-5 h-5 text-brand" />,
    },
  }

  const style = variantStyles[toast.variant]

  return (
    <div
      role="alert"
      aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
      className={`
        pointer-events-auto
        w-full
        ${style.bg}
        backdrop-blur-sm
        rounded-xl
        border
        ${style.border}
        shadow-lg
        overflow-hidden
        transition-all duration-200 ease-out
        ${
          isVisible && !isLeaving
            ? 'opacity-100 translate-x-0'
            : 'opacity-0 translate-x-full'
        }
      `}
      style={{
        transform: isVisible && !isLeaving ? `translateY(${index * -4}px)` : undefined,
      }}
    >
      <div className="flex items-start gap-3 p-4">
        {/* Icon */}
        <div className="flex-shrink-0 mt-0.5">{style.icon}</div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-label-sm text-fg font-medium">{toast.title}</p>
          {toast.description && (
            <p className="text-body-sm text-fg-muted mt-0.5">{toast.description}</p>
          )}
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick()
                handleDismiss()
              }}
              className="mt-2 text-label-xs text-brand hover:text-brand-dark font-medium transition-colors"
            >
              {toast.action.label}
            </button>
          )}
        </div>

        {/* Close button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="flex-shrink-0 p-1 rounded-lg text-fg-muted hover:text-fg hover:bg-black/5 transition-colors"
          aria-label="Dismiss notification"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Progress bar for auto-dismiss */}
      {toast.duration && toast.duration > 0 && (
        <div className="h-1 bg-black/5">
          <div
            className={`h-full ${
              toast.variant === 'error'
                ? 'bg-danger'
                : toast.variant === 'warning'
                ? 'bg-warning'
                : toast.variant === 'success'
                ? 'bg-success'
                : 'bg-brand'
            }`}
            style={{
              animation: `shrink ${toast.duration}ms linear forwards`,
            }}
          />
        </div>
      )}

      <style jsx>{`
        @keyframes shrink {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
      `}</style>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

function SuccessIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function ErrorIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
  )
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  )
}

function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  )
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}
