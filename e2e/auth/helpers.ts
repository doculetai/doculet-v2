/**
 * E2E Test Helpers for Auth Flows
 *
 * Shared utilities for authentication E2E tests.
 */

import { Page, expect } from '@playwright/test'

/**
 * Login as a user with email and password
 */
export async function loginAsUser(
  page: Page,
  email: string,
  password: string,
  options?: {
    waitForRedirect?: boolean
    redirectTo?: string
  }
): Promise<void> {
  await page.goto('/auth/login')

  // Fill in login form
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', password)

  // Submit form
  await page.click('button[type="submit"]')

  // Wait for redirect or success
  if (options?.waitForRedirect) {
    const redirectPath = options.redirectTo ?? '/student'
    await page.waitForURL(`**${redirectPath}`, { timeout: 10000 })
  } else {
    // Wait for form submission to complete
    await page.waitForLoadState('networkidle')
  }
}

/**
 * Create a test user account
 * Note: This requires backend API or test database setup
 */
export async function createTestUser(
  page: Page,
  userData: {
    email: string
    password: string
    firstName: string
    lastName: string
    role: 'student' | 'sponsor' | 'university'
  }
): Promise<void> {
  await page.goto('/auth/signup')

  // Fill in signup form
  await page.fill('input[name="email"]', userData.email)
  await page.fill('input[name="password"]', userData.password)
  await page.fill('input[name="confirmPassword"]', userData.password)
  await page.fill('input[name="firstName"]', userData.firstName)
  await page.fill('input[name="lastName"]', userData.lastName)

  // Select role if role selector exists
  if (userData.role !== 'student') {
    await page.click(`button[data-role="${userData.role}"]`)
  }

  // Accept terms
  await page.check('input[name="acceptTerms"]')

  // Submit form
  await page.click('button[type="submit"]')

  // Wait for success or redirect
  await page.waitForLoadState('networkidle')
}

/**
 * Request password reset
 */
export async function requestPasswordReset(page: Page, email: string): Promise<void> {
  await page.goto('/auth/forgot-password')

  await page.fill('input[type="email"]', email)
  await page.click('button[type="submit"]')

  // Wait for success message
  await page.waitForSelector('text=/check your email/i', { timeout: 5000 })
}

/**
 * Wait for authentication redirect
 */
export async function waitForAuthRedirect(
  page: Page,
  expectedPath?: string
): Promise<void> {
  const defaultPaths = ['/student', '/sponsor', '/university', '/admin']
  const paths = expectedPath ? [expectedPath] : defaultPaths

  await Promise.race(
    paths.map((path) => page.waitForURL(`**${path}`, { timeout: 10000 }))
  )
}

/**
 * Logout current user
 */
export async function logout(page: Page): Promise<void> {
  // Navigate to settings or use logout button
  await page.goto('/student/settings')
  
  // Click logout button (adjust selector based on actual implementation)
  await page.click('button:has-text("Logout")')

  // Wait for redirect to login
  await page.waitForURL('**/auth/login', { timeout: 5000 })
}

/**
 * Verify user is authenticated
 */
export async function expectAuthenticated(page: Page): Promise<void> {
  // Check for authenticated user indicators
  // Adjust selectors based on actual implementation
  await expect(page.locator('[data-testid="user-menu"]').or(page.locator('text=/Settings/i'))).toBeVisible()
}

/**
 * Verify user is not authenticated
 */
export async function expectNotAuthenticated(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/auth\/(login|signup)/)
}

/**
 * Fill TOTP code
 */
export async function fillTotpCode(page: Page, code: string): Promise<void> {
  // TOTP input is typically 6 separate inputs
  const digits = code.split('')
  for (let i = 0; i < digits.length; i++) {
    const digit = digits[i]
    if (digit) {
      await page.fill(`input[aria-label*="Digit ${i + 1}"]`, digit)
    }
  }
}

/**
 * Wait for magic link email (mock in tests)
 * In real E2E tests, you'd need to intercept email or use test email service
 */
export async function waitForMagicLinkEmail(page: Page): Promise<string> {
  // Wait for success message
  await page.waitForSelector('text=/check your email/i', { timeout: 5000 })
  
  // In a real scenario, you'd extract the magic link from email
  // For now, return a mock token
  return 'mock-magic-link-token'
}

/**
 * Navigate to magic link verification
 */
export async function verifyMagicLink(page: Page, token: string): Promise<void> {
  await page.goto(`/auth/magic-link/verify?token=${token}`)
  await waitForAuthRedirect(page)
}

