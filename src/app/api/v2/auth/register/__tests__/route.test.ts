/**
 * register API Route Tests
 *
 * Tests for auth/register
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

describe('register API Routes', () => {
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

  describe('POST /api/v2/auth/register', () => {
    it('should register a new user successfully', async () => {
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
        error: { code: 'PGRST116' }, // Not found
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/register`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
      expect(json.data.message).toContain('Registration successful')
      expect(json.data.user.email).toBe('newuser@example.com')
    })

    it('should return 409 if email already exists', async () => {
      const requestBody = {
        email: 'existing@example.com',
        password: 'SecurePass123!',
        firstName: 'John',
        lastName: 'Doe',
        role: 'student',
      }

      mockSingle.mockResolvedValue({
        data: { id: 'existing-user' },
        error: null,
      })

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/register`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(409)
      expect(json.success).toBe(false)
      expect(json.error).toContain('already exists')
    })

    it('should return 400 for invalid password', async () => {
      const requestBody = {
        email: 'user@example.com',
        password: 'short', // Too short
        firstName: 'John',
        lastName: 'Doe',
        role: 'student',
      }

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/register`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })

    it('should return 400 for invalid email', async () => {
      const requestBody = {
        email: 'invalid-email',
        password: 'SecurePass123!',
        firstName: 'John',
        lastName: 'Doe',
        role: 'student',
      }

      const req = new NextRequest(`http://localhost:3000/api/v2/auth/register`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })
  })
})
