'use client'

/**
 * useModalAuth Hook
 *
 * Modal authentication hook that prevents unauthorized modal access.
 * Provides modal state management with authentication checks.
 */

import { useState, useCallback } from 'react'
import { useAuth, type UserRole } from './useAuth'
import { useToast } from '@/interface/components/ui/Toast'

export function useModalAuth(requiredRole?: UserRole[]) {
  const { user, loading } = useAuth()
  const toast = useToast()
  const [isOpen, setIsOpen] = useState(false)

  const canOpen = !loading && !!user && (!requiredRole || (user.role && requiredRole.includes(user.role)))

  const openModal = useCallback(() => {
    if (!canOpen) {
      toast.error(
        'Authentication required',
        'You must be authenticated to perform this action.'
      )
      return
    }
    setIsOpen(true)
  }, [canOpen, toast])

  const closeModal = useCallback(() => {
    setIsOpen(false)
  }, [])

  return {
    isOpen,
    openModal,
    closeModal,
    canOpen,
    user,
    loading,
  }
}

