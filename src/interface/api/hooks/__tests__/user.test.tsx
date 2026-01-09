/**
 * User Hooks Unit Tests
 *
 * Tests for user profile operations using React Query.
 */

import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useUser, useUpdateProfile, userKeys } from '../user'
import { ReactNode } from 'react'

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  Wrapper.displayName = 'TestWrapper'
  return Wrapper
}

describe('User Hooks', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  describe('userKeys', () => {
    it('should generate correct query keys', () => {
      expect(userKeys.all()).toEqual(['user'])
      expect(userKeys.profile()).toEqual(['user', 'profile'])
      expect(userKeys.detail('123')).toEqual(['user', 'detail', '123'])
    })
  })

  describe('useUser', () => {
    it('should fetch user profile successfully', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'student',
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockUser }),
      })

      const { result } = renderHook(() => useUser(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(result.current.data).toEqual(mockUser)
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/v2/users/me',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      )
    })

    it('should handle fetch errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: false,
          error: { message: 'Unauthorized' },
        }),
      })

      const { result } = renderHook(() => useUser(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isError).toBe(true))

      expect(result.current.error?.message).toBe('Unauthorized')
    })
  })

  describe('useUpdateProfile', () => {
    it('should update user profile successfully', async () => {
      const updatedUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'Jane',
        lastName: 'Doe',
        role: 'student',
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: updatedUser }),
      })

      const { result } = renderHook(() => useUpdateProfile(), {
        wrapper: createWrapper(),
      })

      result.current.mutate({ firstName: 'Jane' })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(result.current.data).toEqual(updatedUser)
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/v2/users/me',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ firstName: 'Jane' }),
        })
      )
    })
  })
})
