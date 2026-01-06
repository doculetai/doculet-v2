/**
 * E2E Test Helpers
 *
 * Shared utilities for Playwright E2E tests.
 */

import { Page, expect } from '@playwright/test'

/**
 * Wait for navigation to complete
 */
export async function waitForNavigation(page: Page, timeout: number = 30000): Promise<void> {
  await page.waitForLoadState('networkidle', { timeout })
}

/**
 * Wait for API response
 */
export async function waitForAPIResponse(
  page: Page,
  urlPattern: string | RegExp,
  timeout: number = 10000
): Promise<void> {
  await page.waitForResponse(
    (response) => {
      const url = response.url()
      if (typeof urlPattern === 'string') {
        return url.includes(urlPattern)
      }
      return urlPattern.test(url)
    },
    { timeout }
  )
}

/**
 * Fill form field by label
 */
export async function fillFieldByLabel(
  page: Page,
  label: string | RegExp,
  value: string
): Promise<void> {
  const field = page.getByLabel(label)
  await field.fill(value)
}

/**
 * Click button by text
 */
export async function clickButtonByText(
  page: Page,
  text: string | RegExp
): Promise<void> {
  const button = page.getByRole('button', { name: text })
  await button.click()
}

/**
 * Click link by text
 */
export async function clickLinkByText(
  page: Page,
  text: string | RegExp
): Promise<void> {
  const link = page.getByRole('link', { name: text })
  await link.click()
}

/**
 * Wait for toast notification
 */
export async function waitForToast(
  page: Page,
  message?: string | RegExp,
  timeout: number = 5000
): Promise<void> {
  const toast = page.locator('[role="alert"], [data-testid="toast"]')
  await toast.waitFor({ timeout })

  if (message) {
    if (typeof message === 'string') {
      await expect(toast).toContainText(message)
    } else {
      await expect(toast).toHaveText(message)
    }
  }
}

/**
 * Wait for loading spinner to disappear
 */
export async function waitForLoadingToComplete(
  page: Page,
  timeout: number = 10000
): Promise<void> {
  // Wait for common loading indicators to disappear
  const loadingSelectors = [
    '[data-testid="loading"]',
    '[data-testid="spinner"]',
    '.loading',
    '[aria-busy="true"]',
  ]

  for (const selector of loadingSelectors) {
    try {
      await page.waitForSelector(selector, { state: 'hidden', timeout: 1000 })
    } catch {
      // Ignore if selector doesn't exist
    }
  }

  // Wait for network to be idle
  await page.waitForLoadState('networkidle', { timeout })
}

/**
 * Take screenshot with timestamp
 */
export async function takeScreenshot(
  page: Page,
  name: string
): Promise<Buffer> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  return page.screenshot({ path: `test-results/screenshots/${name}-${timestamp}.png` })
}

/**
 * Check if element is visible
 */
export async function isVisible(
  page: Page,
  selector: string,
  timeout: number = 5000
): Promise<boolean> {
  try {
    await page.waitForSelector(selector, { state: 'visible', timeout })
    return true
  } catch {
    return false
  }
}

/**
 * Check if element exists
 */
export async function exists(
  page: Page,
  selector: string,
  timeout: number = 5000
): Promise<boolean> {
  try {
    await page.waitForSelector(selector, { timeout })
    return true
  } catch {
    return false
  }
}

/**
 * Get text content of element
 */
export async function getTextContent(
  page: Page,
  selector: string
): Promise<string | null> {
  const element = page.locator(selector)
  return element.textContent()
}

/**
 * Fill TOTP code
 */
export async function fillTotpCode(page: Page, code: string): Promise<void> {
  const digits = code.split('')
  for (let i = 0; i < digits.length; i++) {
    const input = page.locator(`input[aria-label*="Digit ${i + 1}"], input[data-digit="${i + 1}"]`).first()
    await input.fill(digits[i])
  }
}

/**
 * Wait for authentication redirect
 */
export async function waitForAuthRedirect(
  page: Page,
  expectedPath?: string | RegExp,
  timeout: number = 10000
): Promise<void> {
  if (expectedPath) {
    if (typeof expectedPath === 'string') {
      await page.waitForURL(expectedPath, { timeout })
    } else {
      await page.waitForURL(expectedPath, { timeout })
    }
  } else {
    // Wait for any dashboard URL
    await page.waitForURL(/\/(student|sponsor|university|admin)/, { timeout })
  }
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(page: Page): Promise<boolean> {
  const indicators = [
    page.getByRole('button', { name: /log ?out|sign ?out/i }),
    page.getByTestId('user-avatar'),
    page.getByTestId('user-menu'),
  ]

  for (const indicator of indicators) {
    if ((await indicator.count()) > 0) {
      return true
    }
  }

  return false
}

/**
 * Login helper
 */
export async function login(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto('/login')
  await waitForNavigation(page)

  await fillFieldByLabel(page, /email/i, email)
  await fillFieldByLabel(page, /password/i, password)
  await clickButtonByText(page, /sign ?in|log ?in/i)

  await waitForAuthRedirect(page)
}

/**
 * Logout helper
 */
export async function logout(page: Page): Promise<void> {
  // Try to find logout button/link
  const logoutButton = page.getByRole('button', { name: /log ?out|sign ?out/i })
  const logoutLink = page.getByRole('link', { name: /log ?out|sign ?out/i })

  if ((await logoutButton.count()) > 0) {
    await logoutButton.click()
  } else if ((await logoutLink.count()) > 0) {
    await logoutLink.click()
  } else {
    // Try to open user menu first
    const userMenu = page.getByRole('button', { name: /user menu|profile|account/i })
    if ((await userMenu.count()) > 0) {
      await userMenu.click()
      await page.getByRole('menuitem', { name: /log ?out|sign ?out/i }).click()
    }
  }

  await page.waitForURL('/login')
}

/**
 * Upload file helper
 */
export async function uploadFile(
  page: Page,
  fileInputSelector: string,
  filePath: string
): Promise<void> {
  const fileInput = page.locator(fileInputSelector)
  await fileInput.setInputFiles(filePath)
}

/**
 * Select option from dropdown
 */
export async function selectOption(
  page: Page,
  selectLabel: string | RegExp,
  optionValue: string
): Promise<void> {
  const select = page.getByLabel(selectLabel)
  await select.click()
  await page.getByRole('option', { name: optionValue }).click()
}

/**
 * Check checkbox
 */
export async function checkCheckbox(
  page: Page,
  label: string | RegExp
): Promise<void> {
  const checkbox = page.getByLabel(label)
  await checkbox.check()
}

/**
 * Uncheck checkbox
 */
export async function uncheckCheckbox(
  page: Page,
  label: string | RegExp
): Promise<void> {
  const checkbox = page.getByLabel(label)
  await checkbox.uncheck()
}

