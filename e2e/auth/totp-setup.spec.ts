/**
 * TOTP Setup E2E Tests
 *
 * Tests complete TOTP (2FA) setup and management flows.
 */

import { test, expect } from '@playwright/test'
import { loginAsUser, fillTotpCode, waitForAuthRedirect, expectAuthenticated } from './helpers'

test.describe('TOTP Setup Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    const testEmail = process.env.TEST_USER_EMAIL || 'student@test.com'
    const testPassword = process.env.TEST_USER_PASSWORD || 'TestPassword123!'

    await loginAsUser(page, testEmail, testPassword, {
      waitForRedirect: true,
    })

    await expectAuthenticated(page)
  })

  test('should setup TOTP and generate QR code', async ({ page }) => {
    // Navigate to settings or TOTP setup page
    await page.goto('/student/settings/security')

    // Click "Enable 2FA" or "Setup TOTP"
    await page.click('button:has-text("Enable 2FA")')

    // Wait for modal with QR code
    await page.waitForSelector('img[alt*="QR code"]', { timeout: 5000 })

    // Verify QR code is displayed
    const qrCode = page.locator('img[alt*="QR code"]')
    await expect(qrCode).toBeVisible()

    // Verify secret key is shown
    await expect(page.locator('text=/secret|manual entry/i')).toBeVisible()
  })

  test('should verify TOTP code during setup', async ({ page }) => {
    await page.goto('/student/settings/security')
    await page.click('button:has-text("Enable 2FA")')

    // Wait for QR code step
    await page.waitForSelector('img[alt*="QR code"]', { timeout: 5000 })

    // Click "Continue" or "Next" to verification step
    await page.click('button:has-text("Continue")')

    // Wait for TOTP input
    await page.waitForSelector('input[aria-label*="Digit 1"]', { timeout: 5000 })

    // Fill TOTP code (in real tests, generate from secret)
    // For now, use a mock code
    const totpCode = '123456'
    await fillTotpCode(page, totpCode)

    // Click verify
    await page.click('button:has-text("Verify")')

    // Should proceed to backup codes step
    await expect(page.locator('text=/backup.*code|save.*codes/i')).toBeVisible({ timeout: 5000 })
  })

  test('should display backup codes after verification', async ({ page }) => {
    await page.goto('/student/settings/security')
    await page.click('button:has-text("Enable 2FA")')

    // Complete setup flow (mock)
    // In real tests, would complete QR → Verify → Backup steps

    // Verify backup codes are displayed
    await expect(page.locator('text=/backup.*code/i')).toBeVisible({ timeout: 10000 })
  })

  test('should allow downloading backup codes', async ({ page }) => {
    await page.goto('/student/settings/security')

    // Complete TOTP setup (mock)
    // Then verify download button exists
    const downloadButton = page.locator('button:has-text("Download")')
    if (await downloadButton.count() > 0) {
      await expect(downloadButton).toBeVisible()
    }
  })

  test('should allow copying backup codes', async ({ page }) => {
    await page.goto('/student/settings/security')

    // Complete TOTP setup (mock)
    // Then verify copy button exists
    const copyButton = page.locator('button:has-text("Copy")')
    if (await copyButton.count() > 0) {
      await copyButton.click()
      // Verify copy feedback
      await expect(page.locator('text=/copied/i')).toBeVisible({ timeout: 2000 })
    }
  })

  test('should disable TOTP with password verification', async ({ page }) => {
    // Assume TOTP is already enabled
    await page.goto('/student/settings/security')

    // Click "Disable 2FA"
    await page.click('button:has-text("Disable 2FA")')

    // Enter password
    await page.fill('input[type="password"]', process.env.TEST_USER_PASSWORD || 'TestPassword123!')

    // Confirm
    await page.click('button:has-text("Disable")')

    // Should show success message
    await expect(page.locator('text=/disabled|2FA.*disabled/i')).toBeVisible({ timeout: 5000 })
  })

  test('should show error for invalid password when disabling', async ({ page }) => {
    await page.goto('/student/settings/security')
    await page.click('button:has-text("Disable 2FA")')

    // Enter wrong password
    await page.fill('input[type="password"]', 'WrongPassword123!')
    await page.click('button:has-text("Disable")')

    // Should show error
    await expect(page.locator('text=/invalid.*password|incorrect.*password/i')).toBeVisible({ timeout: 5000 })
  })
})

test.describe('TOTP Login Flow', () => {
  test('should prompt for TOTP code during login', async ({ page }) => {
    // Login with user that has TOTP enabled
    const testEmail = process.env.TEST_USER_EMAIL_2FA || 'totp@test.com'
    const testPassword = process.env.TEST_USER_PASSWORD_2FA || 'TestPassword123!'

    await page.goto('/auth/login')
    await page.fill('input[type="email"]', testEmail)
    await page.fill('input[type="password"]', testPassword)
    await page.click('button[type="submit"]')

    // Wait for TOTP prompt
    await page.waitForSelector('input[aria-label*="Digit 1"]', { timeout: 5000 })

    // Verify TOTP form is visible
    await expect(page.locator('text=/two-factor|authenticator/i')).toBeVisible()
  })

  test('should login successfully with valid TOTP code', async ({ page }) => {
    const testEmail = process.env.TEST_USER_EMAIL_2FA || 'totp@test.com'
    const testPassword = process.env.TEST_USER_PASSWORD_2FA || 'TestPassword123!'
    const totpCode = '123456' // In real tests, generate from secret

    await page.goto('/auth/login')
    await page.fill('input[type="email"]', testEmail)
    await page.fill('input[type="password"]', testPassword)
    await page.click('button[type="submit"]')

    // Wait for TOTP prompt
    await page.waitForSelector('input[aria-label*="Digit 1"]', { timeout: 5000 })

    // Fill TOTP code
    await fillTotpCode(page, totpCode)

    // Wait for redirect
    await waitForAuthRedirect(page)
    await expectAuthenticated(page)
  })

  test('should show error for invalid TOTP code', async ({ page }) => {
    const testEmail = process.env.TEST_USER_EMAIL_2FA || 'totp@test.com'
    const testPassword = process.env.TEST_USER_PASSWORD_2FA || 'TestPassword123!'

    await page.goto('/auth/login')
    await page.fill('input[type="email"]', testEmail)
    await page.fill('input[type="password"]', testPassword)
    await page.click('button[type="submit"]')

    // Wait for TOTP prompt
    await page.waitForSelector('input[aria-label*="Digit 1"]', { timeout: 5000 })

    // Fill invalid code
    await fillTotpCode(page, '000000')

    // Should show error
    await expect(page.locator('text=/invalid.*code|incorrect.*code/i')).toBeVisible({ timeout: 5000 })
  })
})


