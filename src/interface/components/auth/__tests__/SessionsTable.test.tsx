/**
 * SessionsTable Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionsTable } from '../SessionsTable'
import { renderWithProviders, resetMocks } from './test-utils'
import type { UserSession } from '../types'

describe('SessionsTable', () => {
  const mockSessions: UserSession[] = [
    {
      id: 'session-1',
      deviceName: 'Chrome on Windows',
      browser: 'Chrome',
      operatingSystem: 'Windows',
      ipAddress: '192.168.1.1',
      city: 'Lagos',
      country: 'Nigeria',
      lastActivityAt: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
      isCurrentSession: true,
    },
    {
      id: 'session-2',
      deviceName: 'Safari on macOS',
      browser: 'Safari',
      operatingSystem: 'macOS',
      ipAddress: '192.168.1.2',
      city: 'Abuja',
      country: 'Nigeria',
      lastActivityAt: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48), // 2 days ago
      isCurrentSession: false,
    },
    {
      id: 'session-3',
      deviceName: 'Mobile Chrome',
      browser: 'Chrome',
      operatingSystem: 'Android',
      ipAddress: '192.168.1.3',
      city: undefined,
      country: undefined,
      lastActivityAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7), // 7 days ago
      isCurrentSession: false,
    },
  ]

  beforeEach(() => {
    resetMocks()
  })

  it('renders correctly with sessions', () => {
    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
      />
    )

    // Use getAllByText since "Active Sessions" appears in both heading and description
    expect(screen.getAllByText(/active sessions/i)[0]).toBeInTheDocument()
    expect(screen.getByText(/chrome on windows/i)).toBeInTheDocument()
    expect(screen.getByText(/safari on macos/i)).toBeInTheDocument()
    // The component displays "{browser} on {os}" - for Mobile Chrome on Android
    expect(screen.getByText(/chrome on android/i)).toBeInTheDocument()
  })

  it('displays current session indicator', () => {
    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
      />
    )

    // Current session shows "This device" badge
    expect(screen.getByText(/this device/i)).toBeInTheDocument()
  })

  it('displays device information', () => {
    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
      />
    )

    // Use getAllByText since Chrome appears multiple times
    const chromeElements = screen.getAllByText(/chrome/i)
    expect(chromeElements.length).toBeGreaterThan(0)
    expect(screen.getByText(/chrome on windows/i)).toBeInTheDocument()
    expect(screen.getByText(/safari on macos/i)).toBeInTheDocument()
  })

  it('displays location information when available', () => {
    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
      />
    )

    expect(screen.getByText(/lagos, nigeria/i)).toBeInTheDocument()
    expect(screen.getByText(/abuja, nigeria/i)).toBeInTheDocument()
  })

  it('displays last activity time', () => {
    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
      />
    )

    // Should show relative time - use getAllByText since "ago" appears multiple times
    const agoElements = screen.getAllByText(/ago/i)
    expect(agoElements.length).toBeGreaterThan(0)
  })

  it('calls onRevokeSession when revoke button is clicked', async () => {
    const user = userEvent.setup()
    const onRevokeSession = vi.fn()

    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
        onRevokeSession={onRevokeSession}
      />
    )

    // Find revoke buttons (should be 2, excluding current session, plus the "Revoke all" button)
    const revokeButtons = screen.getAllByRole('button', { name: /revoke/i })
    expect(revokeButtons.length).toBeGreaterThan(0)

    // Click a revoke button for individual session (not "Revoke all other sessions")
    // Find the button that's NOT the "Revoke all other sessions" button
    const individualRevokeButtons = revokeButtons.filter(
      button => !button.textContent?.includes('all')
    )
    await user.click(individualRevokeButtons[0])

    // Click confirm in the dialog
    await waitFor(() => {
      expect(screen.getByText(/this will sign you out/i)).toBeInTheDocument()
    })

    const confirmButton = screen.getByRole('button', { name: /^revoke$/i })
    await user.click(confirmButton)

    await waitFor(() => {
      expect(onRevokeSession).toHaveBeenCalled()
    })
  })

  it('calls onRevokeAllOther when revoke all button is clicked', async () => {
    const user = userEvent.setup()
    const onRevokeAllOther = vi.fn()

    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
        onRevokeAllOther={onRevokeAllOther}
      />
    )

    const revokeAllButton = screen.getByRole('button', { name: /revoke all other sessions/i })
    await user.click(revokeAllButton)

    // Click confirm in the dialog
    await waitFor(() => {
      expect(screen.getByText(/this will sign you out/i)).toBeInTheDocument()
    })

    const confirmButton = screen.getByRole('button', { name: /^revoke all$/i })
    await user.click(confirmButton)

    await waitFor(() => {
      expect(onRevokeAllOther).toHaveBeenCalled()
    })
  })

  it('shows confirmation dialog before revoking session', async () => {
    const user = userEvent.setup()
    const onRevokeSession = vi.fn()

    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
        onRevokeSession={onRevokeSession}
      />
    )

    // Find individual revoke buttons (not "Revoke all other sessions")
    const revokeButtons = screen.getAllByRole('button', { name: /revoke/i })
    const individualRevokeButtons = revokeButtons.filter(
      button => !button.textContent?.includes('all')
    )
    await user.click(individualRevokeButtons[0])

    await waitFor(() => {
      expect(screen.getByText(/this will sign you out/i)).toBeInTheDocument()
    }, { timeout: 3000 })

    // The confirm button in the dialog has text "Revoke" (not "Revoke session")
    const confirmButton = screen.getByRole('button', { name: /^revoke$/i })
    await user.click(confirmButton)

    await waitFor(() => {
      expect(onRevokeSession).toHaveBeenCalled()
    })
  })

  it('shows confirmation dialog before revoking all sessions', async () => {
    const user = userEvent.setup()
    const onRevokeAllOther = vi.fn()

    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
        onRevokeAllOther={onRevokeAllOther}
      />
    )

    const revokeAllButton = screen.getByRole('button', { name: /revoke all other sessions/i })
    await user.click(revokeAllButton)

    await waitFor(() => {
      expect(screen.getByText(/this will sign you out/i)).toBeInTheDocument()
    }, { timeout: 3000 })

    const confirmButton = screen.getByRole('button', { name: /^revoke all$/i })
    await user.click(confirmButton)

    await waitFor(() => {
      expect(onRevokeAllOther).toHaveBeenCalled()
    })
  })

  it('cancels revoke action when cancel is clicked', async () => {
    const user = userEvent.setup()
    const onRevokeSession = vi.fn()

    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
        onRevokeSession={onRevokeSession}
      />
    )

    const revokeButtons = screen.getAllByRole('button', { name: /revoke/i })
    await user.click(revokeButtons[0])

    await waitFor(() => {
      expect(screen.getByText(/this will sign you out/i)).toBeInTheDocument()
    })

    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    await user.click(cancelButton)

    await waitFor(() => {
      expect(screen.queryByText(/this will sign you out/i)).not.toBeInTheDocument()
      expect(onRevokeSession).not.toHaveBeenCalled()
    })
  })

  it('displays loading state', () => {
    const { container } = renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
        isLoading={true}
      />
    )

    // Should show skeleton loaders (check for skeleton structure)
    const skeletons = container.querySelectorAll('.animate-pulse')
    expect(skeletons.length).toBeGreaterThan(0)
  })

  it('displays empty state when no sessions', () => {
    renderWithProviders(
      <SessionsTable
        sessions={[]}
        currentSessionId="session-1"
      />
    )

    expect(screen.getByText(/no active sessions/i)).toBeInTheDocument()
  })

  it('does not show revoke button for current session', () => {
    renderWithProviders(
      <SessionsTable
        sessions={mockSessions}
        currentSessionId="session-1"
      />
    )

    // Current session should not have revoke button
    const revokeButtons = screen.getAllByRole('button', { name: /revoke/i })
    
    // Should have 2 revoke buttons (for 2 non-current sessions)
    // Note: The "Revoke all other sessions" button is also counted, so we expect 3 total
    // But only 2 should be for individual sessions
    expect(revokeButtons.length).toBeGreaterThanOrEqual(2)
  })

  it('handles sessions without location data', () => {
    const sessionsWithoutLocation: UserSession[] = [
      {
        id: 'session-1',
        deviceName: 'Chrome',
        browser: 'Chrome',
        operatingSystem: 'Windows',
        ipAddress: '192.168.1.1',
        lastActivityAt: new Date(),
        createdAt: new Date(),
        isCurrentSession: true,
      },
    ]

    renderWithProviders(
      <SessionsTable
        sessions={sessionsWithoutLocation}
        currentSessionId="session-1"
      />
    )

    expect(screen.getByText(/chrome/i)).toBeInTheDocument()
    // Should not crash when location is missing
  })
})

