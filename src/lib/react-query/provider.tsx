'use client'

/**
 * React Query Provider
 *
 * Provides TanStack Query client to the application with
 * optimized defaults for the Doculet platform.
 */

import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

interface ReactQueryProviderProps {
  children: React.ReactNode
}

export function ReactQueryProvider({ children }: ReactQueryProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Stale time: 2 minutes - data is fresh for longer
            staleTime: 2 * 60 * 1000,
            // Cache time: 10 minutes - keep data in cache longer
            gcTime: 10 * 60 * 1000,
            // Retry once on failure
            retry: 1,
            // Don't refetch on window focus by default
            refetchOnWindowFocus: false,
            // Don't refetch on reconnect
            refetchOnReconnect: false,
            // Enable structural sharing to prevent unnecessary re-renders
            structuralSharing: true,
            // Use placeholder data for instant UI updates
            placeholderData: (previousData: unknown) => previousData,
          },
          mutations: {
            // Retry once on failure
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}

export default ReactQueryProvider
