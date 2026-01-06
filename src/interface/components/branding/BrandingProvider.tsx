'use client'

/**
 * Branding Provider
 *
 * Context provider for branding configuration.
 * Preloads branding config on app start.
 */

import { createContext, useContext, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { BrandingConfigDTO } from '@/application/branding/dto'

interface BrandingContextValue {
  config: BrandingConfigDTO | null
  isLoading: boolean
  error: Error | null
}

const BrandingContext = createContext<BrandingContextValue>({
  config: null,
  isLoading: false,
  error: null,
})

async function fetchBrandingConfig() {
  const response = await fetch('/api/v2/branding')
  if (!response.ok) {
    throw new Error('Failed to fetch branding configuration')
  }
  return response.json()
}

interface BrandingProviderProps {
  children: ReactNode
}

export function BrandingProvider({ children }: BrandingProviderProps) {
  const { data: config, isLoading, error } = useQuery({
    queryKey: ['branding', 'config'],
    queryFn: fetchBrandingConfig,
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  })

  return (
    <BrandingContext.Provider
      value={{
        config: config ?? null,
        isLoading,
        error: error as Error | null,
      }}
    >
      {children}
    </BrandingContext.Provider>
  )
}

/**
 * Hook to access branding configuration
 */
export function useBranding() {
  const context = useContext(BrandingContext)
  if (!context) {
    throw new Error('useBranding must be used within BrandingProvider')
  }
  return context
}

