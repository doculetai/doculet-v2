/**
 * ForgotPasswordForm Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ForgotPasswordForm } from '../ForgotPasswordForm'
import { renderWithProviders, mockFetchResponse, mockFetchError, resetMocks } from './test-utils'

describe('ForgotPasswordForm', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('renders correctly', () => {
    renderWithProviders(<ForgotPasswordForm />)

    expect(screen.getByLabelText('Forgot password form')).toBeInTheDocument()
    // Use getByRole for better compatibility with happy-dom
    expect(screen.getByRole('textbox', { name: /email/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument()
  })

  it('displays default email if provided', () => {
    renderWithProviders(<ForgotPasswordForm defaultEmail="test@example.com" />)

    const emailInput = screen.getByRole('textbox', { name: /email/i }) as HTMLInputElement
    expect(emailInput.value).toBe('test@example.com')
  })

  it('validates email format', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ForgotPasswordForm />)

    const emailInput = screen.getByRole('textbox', { name: /email/i })
    const submitButton = screen.getByRole('button', { name: /send reset link/i })

    await user.type(emailInput, 'invalid-email')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument()
    })
  })

  it('submits form with valid email', async () => {
    const user = userEvent.setup()
    mockFetchResponse({
      success: true,
      data: {
        message: 'If an account with this email exists, a password reset link has been sent.',
        expiresInMinutes: 60,
      },
    })

    renderWithProviders(<ForgotPasswordForm />)

    const emailInput = screen.getByRole('textbox', { name: /email/i })
    const submitButton = screen.getByRole('button', { name: /send reset link/i })

    await user.type(emailInput, 'test@example.com')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/check your email/i)).toBeInTheDocument()
      expect(screen.getByText(/test@example.com/i)).toBeInTheDocument()
    })

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/v2/auth/password-reset',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@example.com' }),
      })
    )
  })

  it('displays error message on API failure', async () => {
    const user = userEvent.setup()
    mockFetchResponse(
      {
        success: false,
        error: 'Too many requests',
        errorCode: 'TOO_MANY_ATTEMPTS',
      },
      false,
      429
    )

    renderWithProviders(<ForgotPasswordForm />)

    const emailInput = screen.getByRole('textbox', { name: /email/i })
    const submitButton = screen.getByRole('button', { name: /send reset link/i })

    await user.type(emailInput, 'test@example.com')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText(/too many failed attempts/i)).toBeInTheDocument()
    })
  })

  it('handles network errors', async () => {
    const user = userEvent.setup()
    mockFetchError('Network error')

    renderWithProviders(<ForgotPasswordForm />)

    const emailInput = screen.getByRole('textbox', { name: /email/i })
    const submitButton = screen.getByRole('button', { name: /send reset link/i })

    await user.type(emailInput, 'test@example.com')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText(/unexpected error occurred/i)).toBeInTheDocument()
    })
  })

  it('calls onSuccess callback on successful submission', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    mockFetchResponse({
      success: true,
      data: {
        message: 'If an account with this email exists, a password reset link has been sent.',
        expiresInMinutes: 60,
      },
    })

    renderWithProviders(<ForgotPasswordForm onSuccess={onSuccess} />)

    const emailInput = screen.getByRole('textbox', { name: /email/i })
    const submitButton = screen.getByRole('button', { name: /send reset link/i })

    await user.type(emailInput, 'test@example.com')
    await user.click(submitButton)

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalled()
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

    renderWithProviders(<ForgotPasswordForm />)

    const emailInput = screen.getByRole('textbox', { name: /email/i })
    const submitButton = screen.getByRole('button', { name: /send reset link/i })

    await user.type(emailInput, 'test@example.com')
    await user.click(submitButton)

    // Button should show loading state
    expect(screen.getByText(/sending reset link/i)).toBeInTheDocument()

    // Resolve the promise to complete the test
    resolvePromise!({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ success: true, data: {} }),
    })
  })

  it('allows retry after success', async () => {
    const user = userEvent.setup()
    mockFetchResponse({
      success: true,
      data: {
        message: 'If an account with this email exists, a password reset link has been sent.',
        expiresInMinutes: 60,
      },
    })

    renderWithProviders(<ForgotPasswordForm />)

    const emailInput = screen.getByRole('textbox', { name: /email/i })
    const submitButton = screen.getByRole('button', { name: /send reset link/i })

    await user.type(emailInput, 'test@example.com')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/check your email/i)).toBeInTheDocument()
    })

    // Click try again
    const tryAgainButton = screen.getByText(/try again/i)
    await user.click(tryAgainButton)

    // Form should be visible again
    expect(screen.getByRole('textbox', { name: /email/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument()
  })
})

