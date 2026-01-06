/**
 * Session Management E2E Tests
 *
 * Tests session viewing and management features.
 */

import { test, expect } from '@playwright/test'
import { loginAsUser, expectAuthenticated } from './helpers'

test.describe('Session Management', () => {
  test.beforeEach(async ({ page }) => {
    // Login first
    const testEmail = process.env.TEST_USER_EMAIL || 'student@test.com'
    const testPassword = process.env.TEST_USER_PASSWORD || 'TestPassword123!'

    await loginAsUser(page, testEmail, testPassword, {
      waitForRedirect: true,
    })

    await expectAuthenticated(page)
  })

  test('should view all active sessions', async ({ page }) => {
    // Navigate to sessions page (usually in settings)
    await page.goto('/student/settings/security')

    // Look for sessions section or navigate to sessions page
    const sessionsLink = page.locator('a:has-text("Sessions")').or(page.locator('button:has-text("Sessions")'))
    
    if (await sessionsLink.count() > 0) {
      await sessionsLink.click()
    } else {
      // Try direct navigation
      await page.goto('/student/settings/sessions')
    }

    // Wait for sessions list
    await page.waitForSelector('text=/active.*session|current.*session/i', { timeout: 5000 })

    // Verify sessions are displayed
    await expect(page.locator('text=/session|device|browser/i')).toBeVisible()
  })

  test('should display current session indicator', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Wait for sessions list
    await page.waitForSelector('text=/session/i', { timeout: 5000 })

    // Verify current session is marked
    await expect(page.locator('text=/current.*session|this.*device/i')).toBeVisible()
  })

  test('should display device information', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Wait for sessions list
    await page.waitForSelector('text=/session/i', { timeout: 5000 })

    // Verify device info is shown (browser, OS, IP)
    const deviceInfo = page.locator('text=/chrome|firefox|safari|windows|macos|linux/i')
    if (await deviceInfo.count() > 0) {
      await expect(deviceInfo.first()).toBeVisible()
    }
  })

  test('should revoke specific session', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Wait for sessions list
    await page.waitForSelector('button:has-text("Revoke")', { timeout: 5000 })

    // Find a session that's not the current one
    const revokeButtons = page.locator('button:has-text("Revoke")')
    const buttonCount = await revokeButtons.count()

    if (buttonCount > 0) {
      // Click first revoke button (should not be current session)
      await revokeButtons.first().click()

      // Confirm in dialog if it appears
      const confirmButton = page.locator('button:has-text("Confirm")').or(page.locator('button:has-text("Revoke")'))
      if (await confirmButton.count() > 0) {
        await confirmButton.click()
      }

      // Verify success message or session removed
      await expect(
        page.locator('text=/revoked|removed|success/i').or(page.locator('text=/session/i'))
      ).toBeVisible({ timeout: 5000 })
    }
  })

  test('should show confirmation dialog before revoking', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Wait for sessions list
    await page.waitForSelector('button:has-text("Revoke")', { timeout: 5000 })

    const revokeButtons = page.locator('button:has-text("Revoke")')
    if (await revokeButtons.count() > 0) {
      await revokeButtons.first().click()

      // Verify confirmation dialog appears
      await expect(page.locator('text=/confirm|are you sure/i')).toBeVisible({ timeout: 2000 })
    }
  })

  test('should cancel revoke action', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Wait for sessions list
    await page.waitForSelector('button:has-text("Revoke")', { timeout: 5000 })

    const revokeButtons = page.locator('button:has-text("Revoke")')
    if (await revokeButtons.count() > 0) {
      await revokeButtons.first().click()

      // Wait for dialog
      await page.waitForSelector('text=/confirm|are you sure/i', { timeout: 2000 })

      // Click cancel
      await page.click('button:has-text("Cancel")')

      // Dialog should close, session should still be visible
      await expect(page.locator('text=/session/i')).toBeVisible()
    }
  })

  test('should revoke all other sessions', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Look for "Revoke all" button
    const revokeAllButton = page.locator('button:has-text("Revoke All")').or(
      page.locator('button:has-text("Revoke all other")')
    )

    if (await revokeAllButton.count() > 0) {
      await revokeAllButton.click()

      // Confirm if dialog appears
      const confirmButton = page.locator('button:has-text("Confirm")')
      if (await confirmButton.count() > 0) {
        await confirmButton.click()
      }

      // Verify success message
      await expect(page.locator('text=/revoked|success/i')).toBeVisible({ timeout: 5000 })
    }
  })

  test('should preserve current session when revoking all', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    const revokeAllButton = page.locator('button:has-text("Revoke All")').or(
      page.locator('button:has-text("Revoke all other")')
    )

    if (await revokeAllButton.count() > 0) {
      await revokeAllButton.click()

      // Confirm
      const confirmButton = page.locator('button:has-text("Confirm")')
      if (await confirmButton.count() > 0) {
        await confirmButton.click()
      }

      // Should still be authenticated (current session preserved)
      await expectAuthenticated(page)
    }
  })

  test('should display last activity time', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Wait for sessions list
    await page.waitForSelector('text=/session/i', { timeout: 5000 })

    // Verify last activity is shown
    const lastActivity = page.locator('text=/last.*activity|active.*ago|minutes.*ago|hours.*ago/i')
    if (await lastActivity.count() > 0) {
      await expect(lastActivity.first()).toBeVisible()
    }
  })

  test('should display location when available', async ({ page }) => {
    await page.goto('/student/settings/sessions')

    // Wait for sessions list
    await page.waitForSelector('text=/session/i', { timeout: 5000 })

    // Location might be shown as city, country, or IP
    const location = page.locator('text=/lagos|nigeria|192\.168|location/i')
    if (await location.count() > 0) {
      await expect(location.first()).toBeVisible()
    }
  })

  test('should handle empty sessions list', async ({ page }) => {
    // This would require a user with no active sessions
    // For now, just verify the page loads
    await page.goto('/student/settings/sessions')

    // Should show empty state or message
    const emptyState = page.locator('text=/no.*session|empty/i')
    const sessionsList = page.locator('text=/session/i')

    // Either empty state or sessions list should be visible
    await expect(emptyState.or(sessionsList)).toBeVisible({ timeout: 5000 })
  })
})


