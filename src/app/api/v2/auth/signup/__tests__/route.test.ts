/**
 * signup API Route Tests
 *
 * Tests for auth/signup
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from '../route'
import { createClient, createAdminClient } from '@/lib/supabase/server'

// Mock Supabase
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
  createAdminClient: vi.fn(),
}))

// Mock server-only
vi.mock('server-only', () => ({}))

describe('signup API Routes', () => {
  const mockSupabase = {
    auth: {
      signUp: vi.fn(),
    },
  }

  let mockSelect: ReturnType<typeof vi.fn>
  let mockEq: ReturnType<typeof vi.fn>
  let mockSingle: ReturnType<typeof vi.fn>
  let mockInsert: ReturnType<typeof vi.fn>
  let mockFrom: ReturnType<typeof vi.fn>

  let mockAdminClient: {
    from: ReturnType<typeof vi.fn>
    auth: {
      admin: {
        deleteUser: ReturnType<typeof vi.fn>
      }
    }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Setup chainable mocks
    mockSingle = vi.fn()
    mockEq = vi.fn().mockReturnValue({ single: mockSingle })
    mockSelect = vi.fn().mockReturnValue({ eq: mockEq })
    mockInsert = vi.fn().mockResolvedValue({ error: null })
    mockFrom = vi.fn().mockReturnValue({
      select: mockSelect,
      insert: mockInsert,
    })

    mockAdminClient = {
      from: mockFrom,
      auth: {
        admin: {
          deleteUser: vi.fn(),
        },
      },
    }

    vi.mocked(createClient).mockResolvedValue(mockSupabase as any)
    vi.mocked(createAdminClient).mockReturnValue(mockAdminClient as any)
  })

  describe('POST /api/v2/auth/signup', () => {
    it('should handle POST request successfully', async () => {
      const requestBody = {
        email: 'newuser@example.com',
        password: 'SecurePass123!',
        firstName: 'John',
        lastName: 'Doe',
        role: 'student',
      }

      mockSupabase.auth.signUp.mockResolvedValue({
        data: {
          user: {
            id: 'auth-123',
            email: 'newuser@example.com',
          },
        },
        error: null,
      })

      mockSingle.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116' },
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/signup`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
    })

    it('should return 400 for invalid request body', async () => {
      const req = new NextRequest(`http://localhost:3000/api/v2/auth/signup`, {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })
  })
})
