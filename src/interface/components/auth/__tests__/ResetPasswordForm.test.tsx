/**
 * ResetPasswordForm Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ResetPasswordForm } from '../ResetPasswordForm'
import { renderWithProviders, mockFetchResponse, mockFetchError, resetMocks } from './test-utils'

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}))

describe('ResetPasswordForm', () => {
  const mockToken = 'test-reset-token-123'

  beforeEach(() => {
    resetMocks()
  })

  it('renders correctly', () => {
    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    expect(screen.getByLabelText('Reset password form')).toBeInTheDocument()
    // Use getAllByLabelText since there may be multiple password-related labels
    const passwordInputs = screen.getAllByLabelText(/password/i)
    expect(passwordInputs.length).toBeGreaterThanOrEqual(2)
  })

  it('validates required fields', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const submitButton = screen.getByRole('button', { name: /reset password/i })
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument()
      expect(screen.getByText(/please confirm your password/i)).toBeInTheDocument()
    })
  })

  it('validates password strength', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]

    // Type weak password and blur to trigger validation (form uses mode: 'onBlur')
    await user.type(passwordInput, 'weak')
    await user.tab() // Blur the input to trigger validation

    await waitFor(() => {
      expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument()
    })
  })

  it('validates password confirmation match', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'DifferentPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    })
  })

  it('submits form with valid password', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    mockFetchResponse({
      success: true,
      data: {
        message: 'Password has been reset successfully',
      },
    })

    renderWithProviders(<ResetPasswordForm token={mockToken} onSuccess={onSuccess} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/v2/auth/password-reset/confirm',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining(mockToken),
        })
      )
    })

    await waitFor(() => {
      expect(screen.getByText(/password reset successful/i)).toBeInTheDocument()
      expect(onSuccess).toHaveBeenCalled()
    })
  })

  it('displays expired token state', async () => {
    const user = userEvent.setup()
    const onExpired = vi.fn()
    mockFetchResponse(
      {
        success: false,
        error: 'Token expired',
        errorCode: 'TOKEN_EXPIRED',
      },
      false,
      401
    )

    renderWithProviders(<ResetPasswordForm token={mockToken} onExpired={onExpired} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/link expired/i)).toBeInTheDocument()
      expect(screen.getByText(/this password reset link has expired/i)).toBeInTheDocument()
      expect(onExpired).toHaveBeenCalled()
    })
  })

  it('displays invalid token state', async () => {
    const user = userEvent.setup()
    mockFetchResponse(
      {
        success: false,
        error: 'Invalid token',
        errorCode: 'TOKEN_INVALID',
      },
      false,
      400
    )

    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/link expired/i)).toBeInTheDocument()
    })
  })

  it('displays error message on API failure', async () => {
    const user = userEvent.setup()
    mockFetchResponse(
      {
        success: false,
        error: 'Password reset failed',
        errorCode: 'RESET_FAILED',
      },
      false,
      500
    )

    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
  })

  it('handles network errors', async () => {
    const user = userEvent.setup()
    mockFetchError('Network error')

    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText(/unexpected error occurred/i)).toBeInTheDocument()
    })
  })

  it('shows loading state during submission', async () => {
    const user = userEvent.setup()
    // Use a promise that we can control to test loading state
    let resolvePromise: (value: unknown) => void
    const fetchPromise = new Promise((resolve) => {
      resolvePromise = resolve
    })

    global.fetch = vi.fn().mockReturnValue(fetchPromise)

    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.click(submitButton)

    // Button should show loading state
    expect(screen.getByText(/resetting password/i)).toBeInTheDocument()

    // Resolve the promise to complete the test
    resolvePromise!({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ success: true, data: {} }),
    })
  })

  it('toggles password visibility', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] as HTMLInputElement
    const toggleButtons = screen.getAllByLabelText(/show password/i)
    const toggleButton = toggleButtons[0]

    await user.type(passwordInput, 'StrongPass123!')
    expect(passwordInput.type).toBe('password')

    await user.click(toggleButton)
    expect(passwordInput.type).toBe('text')

    await user.click(screen.getAllByLabelText(/hide password/i)[0])
    expect(passwordInput.type).toBe('password')
  })

  it('shows success state after successful reset', async () => {
    const user = userEvent.setup()
    mockFetchResponse({
      success: true,
      data: { message: 'Password reset successful' },
    })

    renderWithProviders(<ResetPasswordForm token={mockToken} />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0]
    const confirmPasswordInput = passwordInputs[1]
    const submitButton = screen.getByRole('button', { name: /reset password/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/password reset successful/i)).toBeInTheDocument()
      expect(screen.getByText(/you will be redirected to the login page/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /continue to login/i })).toBeInTheDocument()
    })
  })
})

