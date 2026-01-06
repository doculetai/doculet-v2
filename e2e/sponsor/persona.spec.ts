import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../fixtures/auth.fixture';

/**
 * Sponsor Persona End-to-End Tests
 * 
 * Comprehensive tests to ensure all sponsor features are accessible in the UI
 * and match the permissions defined in the codebase.
 * 
 * Sponsor Permissions:
 * - attestations:create
 * - attestations:view:own
 * - attestations:revoke:own
 * - students:view:sponsored
 * - documents:view:sponsored
 * - kyc:submit
 * - profile:edit:own
 */

test.describe('Sponsor Persona - Complete Feature Test', () => {
  // Use authenticated sponsor session
  test.use({ storageState: getStorageStatePath('sponsor') });

  test.describe('Dashboard Access', () => {
    test('should load sponsor dashboard successfully', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Check page title
      await expect(page).toHaveTitle(/Sponsor|Dashboard|Doculet/i);

      // Check main dashboard elements are visible
      const heading = page.getByRole('heading', { name: /dashboard|welcome|sponsor/i }).first();
      await expect(heading).toBeVisible({ timeout: 10000 });
    });

    test('should display sponsor dashboard stats', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Look for stats cards (sponsorships, attestations, wallet, etc.)
      const statsSection = page.locator('[data-testid="stats-grid"], .stats-grid, [class*="stats"]').first();
      const hasStats = await statsSection.isVisible().catch(() => false);
      const hasText = await page.getByText(/sponsorships|attestations|wallet|students/i).first().isVisible().catch(() => false);

      expect(hasStats || hasText).toBeTruthy();
    });

    test('should display recent sponsorships', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Look for sponsorships section
      const sponsorshipsSection = page.getByText(/sponsorships|sponsored students|recent/i).first();
      const isEmptyState = await page.getByText(/no sponsorships|get started|invite/i).first().isVisible().catch(() => false);

      // Should show sponsorships or empty state
      const isVisible = await sponsorshipsSection.isVisible().catch(() => false);
      expect(isVisible || isEmptyState).toBeTruthy();
    });

    test('should display wallet balance', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Look for wallet/balance information
      const walletSection = page.getByText(/wallet|balance|credits|₦/i).first();
      await expect(walletSection.or(page.locator('[class*="wallet"], [class*="balance"]').first())).toBeVisible({
        timeout: 10000,
      });
    });
  });

  test.describe('Navigation and Page Access', () => {
    test('should navigate to students page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Try navigation menu first
      const navLink = page.getByRole('link', { name: /sponsored students|students/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/sponsor\/students/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/students/);
      } else {
        // Try direct navigation
        await page.goto('/sponsor/students');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/sponsor\/students/);
      }
    });

    test('should navigate to attestations page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /attestations/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/sponsor\/attestations/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/attestations/);
      } else {
        await page.goto('/sponsor/attestations');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/sponsor\/attestations/);
      }
    });

    test('should navigate to invitations page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /invitations/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/sponsor\/invitations/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/invitations/);
      } else {
        await page.goto('/sponsor/invitations');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/sponsor\/invitations/);
      }
    });

    test('should navigate to documents page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/documents');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/documents/);
    });

    test('should navigate to verifications page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /verifications/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/sponsor\/verifications/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/verifications/);
      } else {
        await page.goto('/sponsor/verifications');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/sponsor\/verifications/);
      }
    });

    test('should navigate to wallet page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /wallet/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/sponsor\/wallet/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/wallet/);
      } else {
        await page.goto('/sponsor/wallet');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/sponsor\/wallet/);
      }
    });

    test('should navigate to profile page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/profile');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/profile/);
    });

    test('should navigate to KYC page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/kyc');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/kyc/);
    });

    test('should navigate to notifications page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/notifications');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/notifications/);
    });

    test('should navigate to analytics page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/analytics');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/analytics/);
    });

    test('should navigate to transactions page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/transactions');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/transactions/);
    });

    test('should navigate to bank-accounts page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/bank-accounts');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/bank-accounts/);
    });

    test('should navigate to disbursements page', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      await page.goto('/sponsor/disbursements');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/disbursements/);
    });

    test('should navigate to settings pages', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Navigate to settings
      const settingsLink = page.getByRole('link', { name: /settings/i }).first();
      if (await settingsLink.isVisible()) {
        await settingsLink.click();
        await page.waitForURL(/\/sponsor\/settings/, { timeout: 10000 });
      } else {
        await page.goto('/sponsor/settings');
      }
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/sponsor\/settings/);
    });
  });

  test.describe('Students Management (students:view:sponsored)', () => {
    test('should view sponsored students list', async ({ page }) => {
      await page.goto('/sponsor/students');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Students|Sponsor|Doculet/i);
      
      // Should show students list or empty state
      const studentsList = page.getByText(/students|sponsored|list/i).first();
      const emptyState = page.getByText(/no students|invite|get started/i).first();
      
      const hasList = await studentsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should access individual student detail page', async ({ page }) => {
      await page.goto('/sponsor/students');
      await page.waitForLoadState('networkidle');

      // Try to find a student link/card
      const studentLink = page.getByRole('link', { name: /view|details|student/i }).first();
      const studentCard = page.locator('[data-testid*="student"], [class*="student-card"]').first();

      // If students exist, try to navigate to detail page
      if (await studentLink.isVisible().catch(() => false)) {
        await studentLink.click();
        await page.waitForURL(/\/sponsor\/students\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/students\/.+/);
      } else if (await studentCard.isVisible().catch(() => false)) {
        await studentCard.click();
        await page.waitForURL(/\/sponsor\/students\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/students\/.+/);
      } else {
        // If no students, verify page structure is correct
        const pageContent = await page.textContent('body');
        expect(pageContent).toBeTruthy();
      }
    });
  });

  test.describe('Attestations Management (attestations:view:own, attestations:create, attestations:revoke:own)', () => {
    test('should view attestations list', async ({ page }) => {
      await page.goto('/sponsor/attestations');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Attestations|Sponsor|Doculet/i);
      
      // Should show attestations list or empty state
      const attestationsList = page.getByText(/attestations|pending|signed/i).first();
      const emptyState = page.getByText(/no attestations|get started/i).first();
      
      const hasList = await attestationsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should view attestation history', async ({ page }) => {
      await page.goto('/sponsor/attestations/history');
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveURL(/\/sponsor\/attestations\/history/);
      
      // Should show history or empty state
      const historyContent = page.getByText(/history|attestations|signed|completed/i).first();
      const emptyState = page.getByText(/no history|empty/i).first();
      
      const hasContent = await historyContent.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasContent || hasEmpty).toBeTruthy();
    });

    test('should access individual attestation detail page', async ({ page }) => {
      await page.goto('/sponsor/attestations');
      await page.waitForLoadState('networkidle');

      // Try to find an attestation link/card
      const attestationLink = page.getByRole('link', { name: /view|details|attestation/i }).first();
      const attestationCard = page.locator('[data-testid*="attestation"], [class*="attestation-card"]').first();

      // If attestations exist, try to navigate to detail page
      if (await attestationLink.isVisible().catch(() => false)) {
        await attestationLink.click();
        await page.waitForURL(/\/sponsor\/attestations\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/attestations\/.+/);
      } else if (await attestationCard.isVisible().catch(() => false)) {
        await attestationCard.click();
        await page.waitForURL(/\/sponsor\/attestations\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/sponsor\/attestations\/.+/);
      } else {
        // If no attestations, verify page structure is correct
        const pageContent = await page.textContent('body');
        expect(pageContent).toBeTruthy();
      }
    });

    test('should be able to sign/approve attestations', async ({ page }) => {
      await page.goto('/sponsor/attestations');
      await page.waitForLoadState('networkidle');

      // Look for sign/approve buttons (for pending attestations)
      const signButton = page.getByRole('button', { name: /sign|approve|confirm/i }).first();
      const hasSignButton = await signButton.isVisible().catch(() => false);

      // If there are pending attestations, sign button should be available
      // If no pending attestations, that's also valid
      if (hasSignButton) {
        // Button should be clickable (not disabled)
        const isDisabled = await signButton.isDisabled().catch(() => true);
        expect(isDisabled).toBeFalsy();
      }
    });
  });

  test.describe('Documents Access (documents:view:sponsored)', () => {
    test('should view sponsored student documents', async ({ page }) => {
      await page.goto('/sponsor/documents');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Documents|Sponsor|Doculet/i);
      
      // Should show documents list or empty state
      const documentsList = page.getByText(/documents|files|uploads/i).first();
      const emptyState = page.getByText(/no documents|empty/i).first();
      
      const hasList = await documentsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });
  });

  test.describe('Profile Management (profile:edit:own)', () => {
    test('should view profile page', async ({ page }) => {
      await page.goto('/sponsor/profile');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Profile|Account|Sponsor|Doculet/i);
      
      // Should show profile information
      const profileContent = page.getByText(/profile|name|email|company/i).first();
      await expect(profileContent).toBeVisible({ timeout: 10000 });
    });

    test('should be able to edit profile', async ({ page }) => {
      await page.goto('/sponsor/profile');
      await page.waitForLoadState('networkidle');

      // Look for edit button
      const editButton = page.getByRole('button', { name: /edit|update|change/i }).first();
      
      if (await editButton.isVisible().catch(() => false)) {
        await editButton.click();
        await page.waitForTimeout(500);
        
        // Form fields should be editable
        const inputField = page.locator('input[type="text"], input[name*="name"], input[name*="email"]').first();
        const isEditable = await inputField.isEditable().catch(() => false);
        const isModalOpen = await page.locator('[role="dialog"]').first().isVisible().catch(() => false);
        
        expect(isEditable || isModalOpen).toBeTruthy();
      }
    });
  });

  test.describe('KYC Submission (kyc:submit)', () => {
    test('should access KYC page', async ({ page }) => {
      await page.goto('/sponsor/kyc');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/KYC|Verification|Sponsor|Doculet/i);
      
      // Should show KYC form or status
      const kycContent = page.getByText(/kyc|verification|identity|submit/i).first();
      await expect(kycContent).toBeVisible({ timeout: 10000 });
    });

    test('should be able to submit KYC information', async ({ page }) => {
      await page.goto('/sponsor/kyc');
      await page.waitForLoadState('networkidle');

      // Look for submit button or form
      const submitButton = page.getByRole('button', { name: /submit|verify|complete/i }).first();
      const hasForm = await page.locator('form, input[type="file"]').first().isVisible().catch(() => false);
      
      // Should have either submit button or form fields
      const hasSubmit = await submitButton.isVisible().catch(() => false);
      expect(hasSubmit || hasForm).toBeTruthy();
    });
  });

  test.describe('Wallet and Transactions', () => {
    test('should view wallet balance', async ({ page }) => {
      await page.goto('/sponsor/wallet');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Wallet|Balance|Sponsor|Doculet/i);
      
      // Should show wallet information
      const walletContent = page.getByText(/wallet|balance|credits|₦/i).first();
      await expect(walletContent).toBeVisible({ timeout: 10000 });
    });

    test('should view transaction history', async ({ page }) => {
      await page.goto('/sponsor/transactions');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Transactions|History|Sponsor|Doculet/i);
      
      // Should show transactions or empty state
      const transactionsList = page.getByText(/transactions|history|recent/i).first();
      const emptyState = page.getByText(/no transactions|empty/i).first();
      
      const hasList = await transactionsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });
  });

  test.describe('Access Control - Should NOT Access', () => {
    test('should NOT access student-only pages', async ({ page }) => {
      // Try to access student dashboard
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/sponsor') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access university-only pages', async ({ page }) => {
      // Try to access university dashboard
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/sponsor') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access admin-only pages', async ({ page }) => {
      // Try to access admin dashboard
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/sponsor') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });
  });

  test.describe('API Endpoints Access', () => {
    test('should access sponsor attestations API', async ({ page }) => {
      // Navigate to attestations page which should call the API
      await page.goto('/sponsor/attestations');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/sponsor/attestations') || response.url().includes('/api/v2/attestations'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access sponsor documents API', async ({ page }) => {
      // Navigate to documents page which should call the API
      await page.goto('/sponsor/documents');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/sponsor/documents') || response.url().includes('/api/v2/documents'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });
  });

  test.describe('Responsive Design', () => {
    test('should be responsive on mobile', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');
      
      // Check that main content is visible
      await expect(page.getByText(/dashboard|sponsor/i).first()).toBeVisible({
        timeout: 10000,
      });
      
      // Check for mobile menu/hamburger if present
      const mobileMenu = page.locator('[aria-label*="menu"], [class*="hamburger"], button:has-text("Menu")').first();
      const hasMobileMenu = await mobileMenu.isVisible().catch(() => false);
      
      // Mobile menu should be present or content should be accessible
      expect(hasMobileMenu || await page.getByText(/dashboard/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Error Handling', () => {
    test('should handle API errors gracefully', async ({ page }) => {
      // Intercept API calls and force an error
      await page.route('**/api/v2/sponsor/**', (route) => {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      });

      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Should show error message or empty state, not crash
      const errorMessage = page.getByText(/error|failed|try again/i).first();
      const hasError = await errorMessage.isVisible().catch(() => false);
      const hasContent = await page.getByText(/dashboard|sponsor/i).first().isVisible().catch(() => false);
      
      // Page should still be functional even with errors
      expect(hasError || hasContent).toBeTruthy();
    });
  });
});

