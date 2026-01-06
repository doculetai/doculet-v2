/**
 * Signup Flow E2E Tests
 *
 * Tests complete signup flows for all user roles.
 */

import { test, expect } from '@playwright/test'
import { createTestUser } from './helpers'

test.describe('Signup Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signup')
  })

  test('should signup as student', async ({ page }) => {
    const timestamp = Date.now()
    const testEmail = `student${timestamp}@test.com`

    await createTestUser(page, {
      email: testEmail,
      password: 'TestPassword123!',
      firstName: 'John',
      lastName: 'Doe',
      role: 'student',
    })

    // Should show success or redirect to verification
    await expect(
      page.locator('text=/account.*created|check.*email|verify.*email/i')
    ).toBeVisible({ timeout: 10000 })
  })

  test('should signup as sponsor', async ({ page }) => {
    const timestamp = Date.now()
    const testEmail = `sponsor${timestamp}@test.com`

    await createTestUser(page, {
      email: testEmail,
      password: 'TestPassword123!',
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'sponsor',
    })

    await expect(
      page.locator('text=/account.*created|check.*email/i')
    ).toBeVisible({ timeout: 10000 })
  })

  test('should signup as university', async ({ page }) => {
    const timestamp = Date.now()
    const testEmail = `university${timestamp}@test.com`

    await createTestUser(page, {
      email: testEmail,
      password: 'TestPassword123!',
      firstName: 'University',
      lastName: 'Admin',
      role: 'university',
    })

    await expect(
      page.locator('text=/account.*created|check.*email/i')
    ).toBeVisible({ timeout: 10000 })
  })

  test('should validate password strength', async ({ page }) => {
    // Try weak password
    await page.fill('input[name="password"]', '123')
    
    // Should show password strength indicator
    await expect(page.locator('text=/weak|very weak/i')).toBeVisible({ timeout: 2000 })
  })

  test('should validate password confirmation match', async ({ page }) => {
    await page.fill('input[name="password"]', 'TestPassword123!')
    await page.fill('input[name="confirmPassword"]', 'DifferentPassword123!')
    await page.click('button[type="submit"]')

    // Should show validation error
    await expect(page.locator('text=/passwords.*match|password.*match/i')).toBeVisible()
  })

  test('should require terms acceptance', async ({ page }) => {
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'TestPassword123!')
    await page.fill('input[name="confirmPassword"]', 'TestPassword123!')
    await page.fill('input[name="firstName"]', 'Test')
    await page.fill('input[name="lastName"]', 'User')

    // Don't check terms
    await page.click('button[type="submit"]')

    // Should show validation error
    await expect(page.locator('text=/accept.*terms|terms.*required/i')).toBeVisible()
  })

  test('should show error for existing email', async ({ page }) => {
    // Use existing email (from test setup)
    const existingEmail = process.env.TEST_USER_EMAIL || 'student@test.com'

    await createTestUser(page, {
      email: existingEmail,
      password: 'TestPassword123!',
      firstName: 'Test',
      lastName: 'User',
      role: 'student',
    })

    // Should show error
    await expect(page.locator('text=/already.*exists|email.*exists/i')).toBeVisible({ timeout: 5000 })
  })

  test('should validate email format', async ({ page }) => {
    await page.fill('input[name="email"]', 'invalid-email')
    await page.fill('input[name="password"]', 'TestPassword123!')
    await page.click('button[type="submit"]')

    // Should show validation error
    await expect(page.locator('text=/valid.*email|email.*format/i')).toBeVisible()
  })

  test('should navigate to login from signup', async ({ page }) => {
    await page.click('a:has-text("Sign in")')

    await expect(page).toHaveURL(/\/auth\/login/)
  })
})

