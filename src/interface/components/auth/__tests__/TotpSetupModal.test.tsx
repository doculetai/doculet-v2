/**
 * TotpSetupModal Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TotpSetupModal } from '../TotpSetupModal'
import { renderWithProviders, resetMocks } from './test-utils'

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockResolvedValue(undefined),
  },
})

// Mock URL.createObjectURL and document methods
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url')
global.URL.revokeObjectURL = vi.fn()

describe('TotpSetupModal', () => {
  const defaultProps = {
    open: true,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    email: 'test@example.com',
    qrCodeDataUrl: 'data:image/png;base64,mock-qr-code',
    secret: 'JBSWY3DPEHPK3PXP',
    backupCodes: ['CODE1', 'CODE2', 'CODE3', 'CODE4', 'CODE5'],
  }

  beforeEach(() => {
    resetMocks()
    vi.clearAllMocks()
  })

  it('renders QR code step when open', () => {
    renderWithProviders(<TotpSetupModal {...defaultProps} />)

    expect(screen.getByText(/set up two-factor authentication/i)).toBeInTheDocument()
    expect(screen.getByText(/scan this qr code/i)).toBeInTheDocument()
    expect(screen.getByAltText(/qr code for authenticator app/i)).toBeInTheDocument()
  })

  it('displays secret key for manual entry', () => {
    renderWithProviders(<TotpSetupModal {...defaultProps} />)

    expect(screen.getByText(/or enter this code manually/i)).toBeInTheDocument()
    expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeInTheDocument()
  })

  it('copies secret to clipboard', async () => {
    const user = userEvent.setup()
    renderWithProviders(<TotpSetupModal {...defaultProps} />)

    const copyButton = screen.getByLabelText(/copy secret key/i)
    await user.click(copyButton)

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('JBSWY3DPEHPK3PXP')
    // The component shows a Check icon when copied, not text "Copied"
    // We verify that the clipboard was called correctly above
  })

  it('advances to verification step', async () => {
    const user = userEvent.setup()
    renderWithProviders(<TotpSetupModal {...defaultProps} />)

    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      expect(screen.getByText(/verify authenticator app/i)).toBeInTheDocument()
      expect(screen.getByText(/enter the 6-digit code/i)).toBeInTheDocument()
    })
  })

  it('allows entering TOTP code digits', async () => {
    const user = userEvent.setup()
    renderWithProviders(<TotpSetupModal {...defaultProps} open={true} />)

    // Advance to verification step
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
      expect(inputs.length).toBeGreaterThan(0)
    })

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
    await user.type(inputs[0], '1')
    await user.type(inputs[1], '2')
    await user.type(inputs[2], '3')
    await user.type(inputs[3], '4')
    await user.type(inputs[4], '5')
    await user.type(inputs[5], '6')

    expect(inputs[0].value).toBe('1')
    expect(inputs[5].value).toBe('6')
  })

  it('validates TOTP code format', async () => {
    const user = userEvent.setup()
    const onVerify = vi.fn().mockResolvedValue(false)
    renderWithProviders(
      <TotpSetupModal {...defaultProps} onVerify={onVerify} open={true} />
    )

    // Advance to verification step
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
      expect(inputs.length).toBeGreaterThan(0)
    })

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
    // Enter incomplete code
    await user.type(inputs[0], '1')
    await user.type(inputs[1], '2')

    const verifyButton = screen.getByRole('button', { name: /verify/i })
    await user.click(verifyButton)

    await waitFor(() => {
      expect(screen.getByText(/code must be 6 digits/i)).toBeInTheDocument()
    })
  })

  it('verifies TOTP code and advances to backup codes', async () => {
    const user = userEvent.setup()
    const onVerify = vi.fn().mockResolvedValue(true)
    renderWithProviders(
      <TotpSetupModal {...defaultProps} onVerify={onVerify} open={true} />
    )

    // Advance to verification step
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
      expect(inputs.length).toBeGreaterThan(0)
    })

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
    await user.type(inputs[0], '1')
    await user.type(inputs[1], '2')
    await user.type(inputs[2], '3')
    await user.type(inputs[3], '4')
    await user.type(inputs[4], '5')
    await user.type(inputs[5], '6')

    const verifyButton = screen.getByRole('button', { name: /verify/i })
    await user.click(verifyButton)

    await waitFor(() => {
      expect(onVerify).toHaveBeenCalledWith('123456')
      expect(screen.getByText(/save your backup codes/i)).toBeInTheDocument()
    })
  })

  it('displays error on invalid TOTP code', async () => {
    const user = userEvent.setup()
    const onVerify = vi.fn().mockResolvedValue(false)
    renderWithProviders(
      <TotpSetupModal {...defaultProps} onVerify={onVerify} open={true} />
    )

    // Advance to verification step
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
      expect(inputs.length).toBeGreaterThan(0)
    })

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
    await user.type(inputs[0], '1')
    await user.type(inputs[1], '2')
    await user.type(inputs[2], '3')
    await user.type(inputs[3], '4')
    await user.type(inputs[4], '5')
    await user.type(inputs[5], '6')

    const verifyButton = screen.getByRole('button', { name: /verify/i })
    await user.click(verifyButton)

    await waitFor(() => {
      expect(screen.getByText(/invalid code/i)).toBeInTheDocument()
    })
  })

  it('displays backup codes step', async () => {
    const user = userEvent.setup()
    const onVerify = vi.fn().mockResolvedValue(true)
    renderWithProviders(
      <TotpSetupModal {...defaultProps} onVerify={onVerify} open={true} />
    )

    // Advance through steps
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
      expect(inputs.length).toBeGreaterThan(0)
    })

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
    await user.type(inputs[0], '1')
    await user.type(inputs[1], '2')
    await user.type(inputs[2], '3')
    await user.type(inputs[3], '4')
    await user.type(inputs[4], '5')
    await user.type(inputs[5], '6')

    const verifyButton = screen.getByRole('button', { name: /verify/i })
    await user.click(verifyButton)

    await waitFor(() => {
      expect(screen.getByText(/save your backup codes/i)).toBeInTheDocument()
      expect(screen.getByText('CODE1')).toBeInTheDocument()
      expect(screen.getByText('CODE2')).toBeInTheDocument()
    })
  })

  it('copies backup codes to clipboard', async () => {
    const user = userEvent.setup()
    const onVerify = vi.fn().mockResolvedValue(true)
    renderWithProviders(
      <TotpSetupModal {...defaultProps} onVerify={onVerify} open={true} />
    )

    // Advance through steps
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
      expect(inputs.length).toBeGreaterThan(0)
    })

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
    await user.type(inputs[0], '1')
    await user.type(inputs[1], '2')
    await user.type(inputs[2], '3')
    await user.type(inputs[3], '4')
    await user.type(inputs[4], '5')
    await user.type(inputs[5], '6')

    const verifyButton = screen.getByRole('button', { name: /verify/i })
    await user.click(verifyButton)

    await waitFor(() => {
      const copyButton = screen.getByRole('button', { name: /copy codes/i })
      expect(copyButton).toBeInTheDocument()
    })

    const copyButton = screen.getByRole('button', { name: /copy codes/i })
    await user.click(copyButton)

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('CODE1')
    )
  })

  it('calls onSuccess when setup is complete', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    const onVerify = vi.fn().mockResolvedValue(true)
    renderWithProviders(
      <TotpSetupModal
        {...defaultProps}
        onSuccess={onSuccess}
        onVerify={onVerify}
        open={true}
      />
    )

    // Advance through steps
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
      expect(inputs.length).toBeGreaterThan(0)
    })

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[]
    await user.type(inputs[0], '1')
    await user.type(inputs[1], '2')
    await user.type(inputs[2], '3')
    await user.type(inputs[3], '4')
    await user.type(inputs[4], '5')
    await user.type(inputs[5], '6')

    const verifyButton = screen.getByRole('button', { name: /verify/i })
    await user.click(verifyButton)

    await waitFor(() => {
      const doneButton = screen.getByRole('button', { name: /done/i })
      expect(doneButton).toBeInTheDocument()
    })

    const doneButton = screen.getByRole('button', { name: /done/i })
    await user.click(doneButton)

    expect(onSuccess).toHaveBeenCalled()
  })

  it('resets state when modal closes', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onVerify = vi.fn().mockResolvedValue(true)
    const { rerender } = renderWithProviders(
      <TotpSetupModal
        {...defaultProps}
        onClose={onClose}
        onVerify={onVerify}
        open={true}
      />
    )

    // Advance to verification step
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)

    await waitFor(() => {
      expect(screen.getByText(/verify authenticator app/i)).toBeInTheDocument()
    })

    // Close modal
    rerender(
      <TotpSetupModal
        {...defaultProps}
        onClose={onClose}
        onVerify={onVerify}
        open={false}
      />
    )

    // Reopen modal
    rerender(
      <TotpSetupModal
        {...defaultProps}
        onClose={onClose}
        onVerify={onVerify}
        open={true}
      />
    )

    // Should be back at QR step
    expect(screen.getByText(/set up two-factor authentication/i)).toBeInTheDocument()
  })

  it('does not render when closed', () => {
    renderWithProviders(<TotpSetupModal {...defaultProps} open={false} />)

    expect(screen.queryByText(/set up two-factor authentication/i)).not.toBeInTheDocument()
  })
})

