/**
 * SignupForm Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SignupForm } from '../SignupForm'
import { renderWithProviders, mockFetchResponse, mockFetchError, resetMocks } from './test-utils'

describe('SignupForm', () => {
  beforeEach(() => {
    resetMocks()
  })

  it('renders correctly', () => {
    renderWithProviders(<SignupForm />)

    expect(screen.getByLabelText('Sign up form')).toBeInTheDocument()
    // Use placeholder text as it's more reliable for finding inputs
    expect(screen.getByPlaceholderText(/you@example.com/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/john/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/doe/i)).toBeInTheDocument()
    // Password inputs don't have placeholders, so use role
    const passwordInputs = screen.getAllByLabelText(/password/i)
    expect(passwordInputs.length).toBeGreaterThanOrEqual(2) // Password and Confirm password
  })

  it('displays role selection tabs', () => {
    renderWithProviders(<SignupForm />)

    expect(screen.getByText('Student')).toBeInTheDocument()
    expect(screen.getByText('Sponsor')).toBeInTheDocument()
    expect(screen.getByText('University')).toBeInTheDocument()
  })

  it('allows selecting different roles', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)

    const sponsorTab = screen.getByRole('tab', { name: /sponsor/i })
    await user.click(sponsorTab)

    expect(sponsorTab).toHaveAttribute('data-state', 'active')
  })

  it('validates required fields', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)

    const submitButton = screen.getByRole('button', { name: /create account/i })
    await user.click(submitButton)

    // The signup form uses passwordSchema which validates strength (min 8 chars), not just presence
    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument()
      expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument()
      expect(screen.getByText(/first name must be at least 2 characters/i)).toBeInTheDocument()
      expect(screen.getByText(/last name must be at least 2 characters/i)).toBeInTheDocument()
    })
  })

  it('validates email format', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)

    const emailInput = screen.getByPlaceholderText(/you@example.com/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })

    await user.type(emailInput, 'invalid-email')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument()
    })
  })

  it('validates password strength', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] // First one is the password field

    // Type weak password and blur to trigger validation (form uses mode: 'onBlur')
    await user.type(passwordInput, 'weak')
    await user.tab() // Blur the input to trigger validation

    await waitFor(() => {
      expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument()
    })
  })

  it('validates password confirmation match', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)

    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] // First one is the password field
    const confirmPasswordInput = passwordInputs[1] // Second one is confirm password
    const submitButton = screen.getByRole('button', { name: /create account/i })

    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'DifferentPass123!')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    })
  })

  it('requires terms acceptance', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)

    const emailInput = screen.getByPlaceholderText(/you@example.com/i)
    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] // First one is the password field
    const confirmPasswordInput = passwordInputs[1] // Second one is confirm password
    const firstNameInput = screen.getByPlaceholderText(/john/i)
    const lastNameInput = screen.getByPlaceholderText(/doe/i)
    const submitButton = screen.getByRole('button', { name: /create account/i })

    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.type(firstNameInput, 'John')
    await user.type(lastNameInput, 'Doe')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/you must accept the terms and conditions/i)).toBeInTheDocument()
    })
  })

  it('submits form with valid data', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    mockFetchResponse({
      success: true,
      data: {
        user: {
          id: '123',
          email: 'test@example.com',
          role: 'student',
        },
      },
    })

    renderWithProviders(<SignupForm onSuccess={onSuccess} />)

    const emailInput = screen.getByPlaceholderText(/you@example.com/i)
    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] // First one is the password field
    const confirmPasswordInput = passwordInputs[1] // Second one is confirm password
    const firstNameInput = screen.getByPlaceholderText(/john/i)
    const lastNameInput = screen.getByPlaceholderText(/doe/i)
    const termsCheckbox = screen.getByRole('checkbox')
    const submitButton = screen.getByRole('button', { name: /create account/i })

    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.type(firstNameInput, 'John')
    await user.type(lastNameInput, 'Doe')
    await user.click(termsCheckbox)
    await user.click(submitButton)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/v2/auth/signup',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: expect.stringContaining('test@example.com'),
        })
      )
    })

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalled()
    })
  })

  it('displays error message on API failure', async () => {
    const user = userEvent.setup()
    mockFetchResponse(
      {
        success: false,
        error: 'An account with this email already exists',
        errorCode: 'EMAIL_ALREADY_EXISTS',
      },
      false,
      409
    )

    renderWithProviders(<SignupForm />)

    const emailInput = screen.getByPlaceholderText(/you@example.com/i)
    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] // First one is the password field
    const confirmPasswordInput = passwordInputs[1] // Second one is confirm password
    const firstNameInput = screen.getByPlaceholderText(/john/i)
    const lastNameInput = screen.getByPlaceholderText(/doe/i)
    const termsCheckbox = screen.getByRole('checkbox')
    const submitButton = screen.getByRole('button', { name: /create account/i })

    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.type(firstNameInput, 'John')
    await user.type(lastNameInput, 'Doe')
    await user.click(termsCheckbox)
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText(/account with this email already exists/i)).toBeInTheDocument()
    })
  })

  it('handles network errors', async () => {
    const user = userEvent.setup()
    mockFetchError('Network error')

    renderWithProviders(<SignupForm />)

    const emailInput = screen.getByPlaceholderText(/you@example.com/i)
    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] // First one is the password field
    const confirmPasswordInput = passwordInputs[1] // Second one is confirm password
    const firstNameInput = screen.getByPlaceholderText(/john/i)
    const lastNameInput = screen.getByPlaceholderText(/doe/i)
    const termsCheckbox = screen.getByRole('checkbox')
    const submitButton = screen.getByRole('button', { name: /create account/i })

    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.type(firstNameInput, 'John')
    await user.type(lastNameInput, 'Doe')
    await user.click(termsCheckbox)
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

    renderWithProviders(<SignupForm />)

    const emailInput = screen.getByPlaceholderText(/you@example.com/i)
    const passwordInputs = screen.getAllByLabelText(/password/i)
    const passwordInput = passwordInputs[0] // First one is the password field
    const confirmPasswordInput = passwordInputs[1] // Second one is confirm password
    const firstNameInput = screen.getByPlaceholderText(/john/i)
    const lastNameInput = screen.getByPlaceholderText(/doe/i)
    const termsCheckbox = screen.getByRole('checkbox')
    const submitButton = screen.getByRole('button', { name: /create account/i })

    await user.type(emailInput, 'test@example.com')
    await user.type(passwordInput, 'StrongPass123!')
    await user.type(confirmPasswordInput, 'StrongPass123!')
    await user.type(firstNameInput, 'John')
    await user.type(lastNameInput, 'Doe')
    await user.click(termsCheckbox)
    await user.click(submitButton)

    // Button should show loading state
    expect(screen.getByText(/creating account/i)).toBeInTheDocument()

    // Resolve the promise to complete the test
    resolvePromise!({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ success: true, data: {} }),
    })
  })

  it('filters roles based on allowedRoles prop', () => {
    renderWithProviders(<SignupForm allowedRoles={['student', 'sponsor']} />)

    expect(screen.getByText('Student')).toBeInTheDocument()
    expect(screen.getByText('Sponsor')).toBeInTheDocument()
    expect(screen.queryByText('University')).not.toBeInTheDocument()
  })

  it('uses defaultRole when provided', () => {
    renderWithProviders(<SignupForm defaultRole="sponsor" />)

    const sponsorTab = screen.getByRole('tab', { name: /sponsor/i })
    expect(sponsorTab).toHaveAttribute('data-state', 'active')
  })
})

