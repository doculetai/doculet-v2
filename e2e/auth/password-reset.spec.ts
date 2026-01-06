/**
 * Password Reset Flow E2E Tests
 */

import { test, expect } from '@playwright/test'
import { requestPasswordReset } from './helpers'

test.describe('Password Reset Flow', () => {
  test('should request password reset', async ({ page }) => {
    const testEmail = process.env.TEST_USER_EMAIL || 'student@test.com'

    await requestPasswordReset(page, testEmail)

    // Should show success message
    await expect(page.locator('text=/check.*email|email.*sent/i')).toBeVisible({ timeout: 5000 })
  })

  test('should show error for invalid email format', async ({ page }) => {
    await page.goto('/auth/forgot-password')
    await page.fill('input[type="email"]', 'invalid-email')
    await page.click('button[type="submit"]')

    // Should show validation error
    await expect(page.locator('text=/valid.*email/i')).toBeVisible()
  })

  test('should navigate to login from forgot password', async ({ page }) => {
    await page.goto('/auth/forgot-password')
    await page.click('a:has-text("Back to login")')

    await expect(page).toHaveURL(/\/auth\/login/)
  })

  test('should reset password with valid token', async ({ page }) => {
    // Note: This requires a valid reset token
    // In real tests, you'd extract this from email or test database
    const resetToken = process.env.TEST_RESET_TOKEN || 'mock-token'
    const newPassword = 'NewPassword123!'

    await page.goto(`/auth/reset-password?token=${resetToken}`)

    // Fill new password
    await page.fill('input[name="password"]', newPassword)
    await page.fill('input[name="confirmPassword"]', newPassword)
    await page.click('button[type="submit"]')

    // Should show success and redirect to login
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 10000 })
  })

  test('should show error for expired token', async ({ page }) => {
    // Use expired token
    const expiredToken = 'expired-token'

    await page.goto(`/auth/reset-password?token=${expiredToken}`)

    // Should show expired message
    await expect(page.locator('text=/expired|invalid.*link/i')).toBeVisible({ timeout: 5000 })
  })
})

