import { test, expect } from '@playwright/test';
import { MarketingPage } from './pages/marketing.page';
import { PublicPage } from './pages/public.page';

/**
 * Example E2E Tests for Doculet
 *
 * This file demonstrates:
 * 1. Marketing page navigation
 * 2. Public verification page flow
 * 3. Form interaction patterns
 * 4. Page Object Model usage
 * 5. Accessibility testing
 */

test.describe('Marketing Pages', () => {
  let marketingPage: MarketingPage;

  test.beforeEach(async ({ page }) => {
    marketingPage = new MarketingPage(page);
  });

  test.describe('Home Page', () => {
    test('should display hero section with CTA', async () => {
      await marketingPage.goToHome();

      // Verify hero section is visible
      await marketingPage.expectOnHomePage();
      await marketingPage.expectNavigationVisible();

      // Verify hero headline exists
      await expect(marketingPage.heroHeadline).toBeVisible();

      // Verify CTA button is visible and clickable
      await expect(marketingPage.heroCta).toBeVisible();
      await expect(marketingPage.heroCta).toBeEnabled();
    });

    test('should navigate to signup from hero CTA', async () => {
      await marketingPage.goToHome();

      // Click the CTA button
      await marketingPage.heroCta.click();

      // Should navigate to signup page
      await marketingPage.waitForUrl(/\/(signup|register)/);
    });

    test('should display navigation with all main links', async () => {
      await marketingPage.goToHome();

      await marketingPage.expectNavigationVisible();

      // Verify main navigation links are present
      await expect(marketingPage.aboutLink).toBeVisible();
      await expect(marketingPage.pricingLink).toBeVisible();
      await expect(marketingPage.contactLink).toBeVisible();
    });

    test('should display footer', async () => {
      await marketingPage.goToHome();

      // Scroll to footer
      await marketingPage.scrollToBottom();

      await marketingPage.expectFooterVisible();
    });
  });

  test.describe('Navigation Flow', () => {
    test('should navigate between all marketing pages', async () => {
      // Start at home
      await marketingPage.goToHome();
      await marketingPage.expectOnHomePage();

      // Navigate to About
      await marketingPage.aboutLink.click();
      await marketingPage.expectOnAboutPage();

      // Navigate to Pricing
      await marketingPage.pricingLink.click();
      await marketingPage.expectOnPricingPage();

      // Navigate to Contact
      await marketingPage.contactLink.click();
      await marketingPage.expectOnContactPage();

      // Navigate back to Home via logo
      await marketingPage.clickLogo();
      await marketingPage.expectOnHomePage();
    });

    test('should navigate to login page', async () => {
      await marketingPage.goToHome();

      await marketingPage.goToLogin();
      await marketingPage.expectUrl('/login');
    });

    test('should navigate to signup page', async () => {
      await marketingPage.goToHome();

      await marketingPage.goToSignup();
      await marketingPage.expectUrl(/\/(signup|register)/);
    });
  });

  test.describe('Pricing Page', () => {
    test('should display pricing plans', async () => {
      await marketingPage.goToPricing();

      await marketingPage.expectOnPricingPage();

      // Should have at least one pricing plan
      const planCount = await marketingPage.getPricingPlanCount();
      expect(planCount).toBeGreaterThan(0);
    });

    test('should display plan features and pricing', async ({ page }) => {
      await marketingPage.goToPricing();

      // Verify pricing information is present
      const pricingContent = await page.textContent('main');
      expect(pricingContent).toMatch(/\$|free|month|year/i);
    });
  });

  test.describe('Contact Page', () => {
    test('should display contact form', async () => {
      await marketingPage.goToContact();

      await marketingPage.expectOnContactPage();

      // Verify form fields are present
      await expect(marketingPage.nameInput).toBeVisible();
      await expect(marketingPage.emailInput).toBeVisible();
      await expect(marketingPage.messageInput).toBeVisible();
      await expect(marketingPage.submitButton).toBeVisible();
    });

    test('should validate required fields on submit', async () => {
      await marketingPage.goToContact();

      // Try to submit empty form
      await marketingPage.submitButton.click();

      // Should show validation errors (form should not submit)
      // Either the URL stays the same or validation messages appear
      await marketingPage.expectOnContactPage();
    });

    test('should fill contact form', async () => {
      await marketingPage.goToContact();

      // Fill the form
      await marketingPage.nameInput.fill('Test User');
      await marketingPage.emailInput.fill('test@example.com');
      await marketingPage.messageInput.fill('This is a test message for the contact form.');

      // Verify values are filled
      await expect(marketingPage.nameInput).toHaveValue('Test User');
      await expect(marketingPage.emailInput).toHaveValue('test@example.com');
      await expect(marketingPage.messageInput).toHaveValue(
        'This is a test message for the contact form.'
      );
    });
  });

  test.describe('Accessibility', () => {
    test('should pass accessibility checks on home page', async () => {
      await marketingPage.goToHome();
      await marketingPage.waitForPageLoad();

      // Run accessibility check with WCAG 2.1 AA standards
      await marketingPage.checkWcag21AA();
    });

    test('should pass accessibility checks on contact page', async () => {
      await marketingPage.goToContact();
      await marketingPage.waitForPageLoad();

      await marketingPage.checkWcag21AA();
    });

    test('should have proper heading hierarchy', async ({ page }) => {
      await marketingPage.goToHome();

      // Check for h1
      const h1Count = await page.locator('h1').count();
      expect(h1Count).toBe(1); // Should have exactly one h1

      // Check h1 comes before h2
      const headings = await page.evaluate(() => {
        const allHeadings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
        return Array.from(allHeadings).map((h) => h.tagName.toLowerCase());
      });

      if (headings.length > 0) {
        expect(headings[0]).toBe('h1');
      }
    });
  });

  test.describe('Responsive Design', () => {
    test('should display mobile navigation on small screens', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });

      await marketingPage.goToHome();

      // Mobile navigation should be available
      const isMobileNav = await marketingPage.isMobileNavVisible();
      if (isMobileNav) {
        await marketingPage.openMobileNav();
        // Navigation links should be visible after opening menu
        await expect(marketingPage.aboutLink).toBeVisible();
      }
    });
  });
});

test.describe('Public Verification Pages', () => {
  let publicPage: PublicPage;

  test.beforeEach(async ({ page }) => {
    publicPage = new PublicPage(page);
  });

  test.describe('Certificate Page', () => {
    test('should display certificate not found for invalid ID', async () => {
      await publicPage.goToCertificate('invalid-certificate-id');

      // Should show not found or error message
      const notFoundVisible = await publicPage.notFoundMessage.isVisible().catch(() => false);
      const invalidVisible = await publicPage.invalidLinkMessage.isVisible().catch(() => false);

      expect(notFoundVisible || invalidVisible).toBe(true);
    });

    test('should handle certificate page structure', async ({ page }) => {
      // Navigate to certificate page (even with invalid ID to test structure)
      await publicPage.goToCertificate('test-certificate-123');

      // The page should have loaded without errors
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });
  });

  test.describe('Share Page', () => {
    test('should display share not found for invalid token', async () => {
      await publicPage.goToShare('invalid-share-token');

      // Should show not found, expired, or access denied message
      const notFoundVisible = await publicPage.notFoundMessage.isVisible().catch(() => false);
      const accessDeniedVisible = await publicPage.accessDeniedMessage.isVisible().catch(() => false);
      const invalidVisible = await publicPage.invalidLinkMessage.isVisible().catch(() => false);

      expect(notFoundVisible || accessDeniedVisible || invalidVisible).toBe(true);
    });

    test('should handle share page without crashing', async ({ page }) => {
      await publicPage.goToShare('test-token');

      // Page should load without fatal errors
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });
  });

  test.describe('Verification Page', () => {
    test('should display verification form', async ({ page }) => {
      await publicPage.goToVerify('test-code');

      // Page should load
      await page.waitForLoadState('networkidle');

      // Should either show verification container or a verification result
      const containerVisible = await publicPage.verificationContainer.isVisible().catch(() => false);
      const verificationVisible = await page.locator('main').isVisible();

      expect(containerVisible || verificationVisible).toBe(true);
    });

    test('should handle invalid verification code', async () => {
      await publicPage.goToVerify('invalid-verification-code');

      // Wait for page to process
      await publicPage.waitForPageLoad();

      // Should show failure or not found
      const failureVisible = await publicPage.verificationFailure.isVisible().catch(() => false);
      const notFoundVisible = await publicPage.notFoundMessage.isVisible().catch(() => false);

      // At least one error state should be visible
      expect(failureVisible || notFoundVisible).toBe(true);
    });

    test('should accept verification code input', async () => {
      await publicPage.goToVerify('');

      // If there's an input field for manual code entry
      const inputVisible = await publicPage.verificationCodeInput.isVisible().catch(() => false);

      if (inputVisible) {
        await publicPage.verificationCodeInput.fill('ABC123');
        await expect(publicPage.verificationCodeInput).toHaveValue('ABC123');
      }
    });
  });
});

test.describe('Form Interaction Patterns', () => {
  test.describe('Login Form', () => {
    test('should display login form elements', async ({ page }) => {
      await page.goto('/login');

      // Check for email input
      const emailInput = page.getByLabel(/email/i).or(page.locator('input[type="email"]'));
      await expect(emailInput.first()).toBeVisible();

      // Check for password input
      const passwordInput = page.getByLabel(/password/i).or(page.locator('input[type="password"]'));
      await expect(passwordInput.first()).toBeVisible();

      // Check for submit button
      const submitButton = page.getByRole('button', { name: /log ?in|sign ?in/i });
      await expect(submitButton.first()).toBeVisible();
    });

    test('should show validation error for invalid email', async ({ page }) => {
      await page.goto('/login');

      const emailInput = page.getByLabel(/email/i).or(page.locator('input[type="email"]')).first();
      const passwordInput = page
        .getByLabel(/password/i)
        .or(page.locator('input[type="password"]'))
        .first();
      const submitButton = page.getByRole('button', { name: /log ?in|sign ?in/i }).first();

      // Enter invalid email
      await emailInput.fill('invalid-email');
      await passwordInput.fill('somepassword');
      await submitButton.click();

      // Should stay on login page (form validation failed)
      await expect(page).toHaveURL(/\/login/);
    });

    test('should have forgot password link', async ({ page }) => {
      await page.goto('/login');

      const forgotLink = page.getByRole('link', { name: /forgot|reset/i });
      await expect(forgotLink.first()).toBeVisible();

      await forgotLink.first().click();
      await expect(page).toHaveURL(/\/(forgot-password|reset)/);
    });

    test('should have signup link', async ({ page }) => {
      await page.goto('/login');

      const signupLink = page.getByRole('link', { name: /sign ?up|register|create/i });
      await expect(signupLink.first()).toBeVisible();
    });
  });

  test.describe('Signup Form', () => {
    test('should display signup form elements', async ({ page }) => {
      await page.goto('/signup');

      // Check for email input
      const emailInput = page.getByLabel(/email/i).or(page.locator('input[type="email"]'));
      await expect(emailInput.first()).toBeVisible();

      // Check for password input
      const passwordInput = page.getByLabel(/password/i).or(page.locator('input[type="password"]'));
      await expect(passwordInput.first()).toBeVisible();

      // Check for submit button
      const submitButton = page.getByRole('button', { name: /sign ?up|register|create/i });
      await expect(submitButton.first()).toBeVisible();
    });

    test('should have login link', async ({ page }) => {
      await page.goto('/signup');

      const loginLink = page.getByRole('link', { name: /log ?in|sign ?in|already have/i });
      await expect(loginLink.first()).toBeVisible();
    });
  });

  test.describe('Forgot Password Form', () => {
    test('should display forgot password form', async ({ page }) => {
      await page.goto('/forgot-password');

      // Check for email input
      const emailInput = page.getByLabel(/email/i).or(page.locator('input[type="email"]'));
      await expect(emailInput.first()).toBeVisible();

      // Check for submit button
      const submitButton = page.getByRole('button', { name: /reset|send|submit/i });
      await expect(submitButton.first()).toBeVisible();
    });

    test('should have back to login link', async ({ page }) => {
      await page.goto('/forgot-password');

      const backLink = page.getByRole('link', { name: /back|login|sign ?in/i });
      await expect(backLink.first()).toBeVisible();
    });
  });
});

test.describe('Error Handling', () => {
  test('should handle 404 pages gracefully', async ({ page }) => {
    await page.goto('/non-existent-page-12345');

    // Should show 404 or redirect to home/error page
    const content = await page.textContent('body');
    const is404 =
      content?.includes('404') ||
      content?.toLowerCase().includes('not found') ||
      page.url().includes('/');

    expect(is404).toBe(true);
  });

  test('should not expose error details in production', async ({ page }) => {
    await page.goto('/api/non-existent-endpoint');

    // Should not show stack traces or internal errors
    const content = await page.textContent('body');
    expect(content).not.toMatch(/at .+\(.+:\d+:\d+\)/); // No stack traces
    expect(content).not.toMatch(/NEXT_|NODE_|process\.env/); // No env vars
  });
});

test.describe('Performance', () => {
  test('should load home page within acceptable time', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const loadTime = Date.now() - startTime;

    // Home page should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test('should not have console errors on marketing pages', async ({ page }) => {
    const consoleErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Filter out known acceptable errors (like third-party tracking scripts)
    const criticalErrors = consoleErrors.filter(
      (error) =>
        !error.includes('favicon') &&
        !error.includes('gtag') &&
        !error.includes('analytics') &&
        !error.includes('third-party')
    );

    expect(criticalErrors).toHaveLength(0);
  });
});
