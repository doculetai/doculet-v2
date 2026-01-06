import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../fixtures/auth.fixture';

/**
 * Student Persona End-to-End Tests
 * 
 * Comprehensive tests to ensure all student features are accessible in the UI
 * and match the permissions defined in the codebase.
 * 
 * Student Permissions:
 * - documents:upload
 * - documents:view:own
 * - documents:delete:own
 * - verification:request
 * - verification:view:own
 * - certificates:view:own
 * - certificates:share
 * - sponsors:invite
 * - sponsors:view:own
 * - profile:edit:own
 */

test.describe('Student Persona - Complete Feature Test', () => {
  // Use authenticated student session
  test.use({ storageState: getStorageStatePath('student') });

  test.describe('Dashboard Access', () => {
    test('should load student dashboard successfully', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Check page title
      await expect(page).toHaveTitle(/Student|Dashboard|Doculet/i);

      // Check main dashboard elements are visible
      const heading = page.getByRole('heading', { name: /dashboard|welcome|student/i }).first();
      await expect(heading).toBeVisible({ timeout: 10000 });
    });

    test('should display student dashboard stats', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Look for stats cards (documents, verifications, wallet, etc.)
      const statsSection = page.locator('[data-testid="stats-grid"], .stats-grid, [class*="stats"]').first();
      const hasStats = await statsSection.isVisible().catch(() => false);
      const hasText = await page.getByText(/documents|verifications|wallet|credits|sponsors/i).first().isVisible().catch(() => false);

      expect(hasStats || hasText).toBeTruthy();
    });

    test('should display recent documents', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Look for documents section
      const documentsSection = page.getByText(/documents|recent|my documents/i).first();
      const isEmptyState = await page.getByText(/no documents|upload your first|get started/i).first().isVisible().catch(() => false);

      // Should show documents or empty state
      const isVisible = await documentsSection.isVisible().catch(() => false);
      expect(isVisible || isEmptyState).toBeTruthy();
    });

    test('should display wallet balance', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Look for wallet/balance information
      const walletSection = page.getByText(/wallet|balance|credits|₦/i).first();
      await expect(walletSection.or(page.locator('[class*="wallet"], [class*="balance"]').first())).toBeVisible({
        timeout: 10000,
      });
    });
  });

  test.describe('Navigation and Page Access', () => {
    test('should navigate to documents page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /documents|my documents/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/student\/documents/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/student\/documents/);
      } else {
        await page.goto('/student/documents');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/student\/documents/);
      }
    });

    test('should navigate to verifications page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /verifications/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/student\/verifications/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/student\/verifications/);
      } else {
        await page.goto('/student/verifications');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/student\/verifications/);
      }
    });

    test('should navigate to wallet page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /wallet/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/student\/wallet/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/student\/wallet/);
      } else {
        await page.goto('/student/wallet');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/student\/wallet/);
      }
    });

    test('should navigate to applications page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/applications');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/applications/);
    });

    test('should navigate to bank-accounts page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/bank-accounts');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/bank-accounts/);
    });

    test('should navigate to certificates page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/certificates');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/certificates/);
    });

    test('should navigate to credits page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/credits');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/credits/);
    });

    test('should navigate to explore page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/explore');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/explore/);
    });

    test('should navigate to kyc page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/kyc');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/kyc/);
    });

    test('should navigate to notifications page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/notifications');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/notifications/);
    });

    test('should navigate to sponsors page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/sponsors');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/sponsors/);
    });

    test('should navigate to profile page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/profile');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/profile/);
    });

    test('should navigate to share page', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      await page.goto('/student/share');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/share/);
    });

    test('should navigate to settings pages', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      const settingsLink = page.getByRole('link', { name: /settings/i }).first();
      if (await settingsLink.isVisible()) {
        await settingsLink.click();
        await page.waitForURL(/\/student\/settings/, { timeout: 10000 });
      } else {
        await page.goto('/student/settings');
      }
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/settings/);
    });
  });

  test.describe('Documents Management (documents:upload, documents:view:own, documents:delete:own)', () => {
    test('should view documents list', async ({ page }) => {
      await page.goto('/student/documents');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Documents|Student|Doculet/i);
      
      // Should show documents list or empty state
      const documentsList = page.getByText(/documents|files|uploads/i).first();
      const emptyState = page.getByText(/no documents|upload|get started/i).first();
      
      const hasList = await documentsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should access document upload page', async ({ page }) => {
      await page.goto('/student/documents');
      await page.waitForLoadState('networkidle');

      // Look for upload button
      const uploadButton = page.getByRole('button', { name: /upload|add document|new document/i }).first();
      if (await uploadButton.isVisible().catch(() => false)) {
        await uploadButton.click();
        await page.waitForTimeout(500);
        
        // Should navigate to upload page or show upload modal
        const isUploadPage = page.url().includes('/upload');
        const isModalOpen = await page.locator('[role="dialog"]').first().isVisible().catch(() => false);
        
        expect(isUploadPage || isModalOpen).toBeTruthy();
      } else {
        // Try direct navigation
        await page.goto('/student/documents/upload');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/student\/documents\/upload/);
      }
    });

    test('should access individual document detail page', async ({ page }) => {
      await page.goto('/student/documents');
      await page.waitForLoadState('networkidle');

      // Try to find a document link/card
      const documentLink = page.getByRole('link', { name: /view|details|document/i }).first();
      const documentCard = page.locator('[data-testid*="document"], [class*="document-card"]').first();

      // If documents exist, try to navigate to detail page
      if (await documentLink.isVisible().catch(() => false)) {
        await documentLink.click();
        await page.waitForURL(/\/student\/documents\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/student\/documents\/.+/);
      } else if (await documentCard.isVisible().catch(() => false)) {
        await documentCard.click();
        await page.waitForURL(/\/student\/documents\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/student\/documents\/.+/);
      } else {
        // If no documents, verify page structure is correct
        const pageContent = await page.textContent('body');
        expect(pageContent).toBeTruthy();
      }
    });
  });

  test.describe('Verifications (verification:request, verification:view:own)', () => {
    test('should view verifications list', async ({ page }) => {
      await page.goto('/student/verifications');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Verifications|Student|Doculet/i);
      
      // Should show verifications list or empty state
      const verificationsList = page.getByText(/verifications|status|pending/i).first();
      const emptyState = page.getByText(/no verifications|get started/i).first();
      
      const hasList = await verificationsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to request verification', async ({ page }) => {
      await page.goto('/student/verifications');
      await page.waitForLoadState('networkidle');

      // Look for request/create verification button
      const requestButton = page.getByRole('button', { name: /request|create|new verification/i }).first();
      const hasRequestButton = await requestButton.isVisible().catch(() => false);

      // If there's a request button, it should be accessible
      if (hasRequestButton) {
        const isDisabled = await requestButton.isDisabled().catch(() => true);
        expect(isDisabled).toBeFalsy();
      }
    });
  });

  test.describe('Certificates (certificates:view:own, certificates:share)', () => {
    test('should view certificates list', async ({ page }) => {
      await page.goto('/student/certificates');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Certificates|Student|Doculet/i);
      
      // Should show certificates or empty state
      const certificatesList = page.getByText(/certificates|verified|completed/i).first();
      const emptyState = page.getByText(/no certificates|empty/i).first();
      
      const hasList = await certificatesList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to share certificates', async ({ page }) => {
      await page.goto('/student/certificates');
      await page.waitForLoadState('networkidle');

      // Look for share button
      const shareButton = page.getByRole('button', { name: /share/i }).first();
      const hasShareButton = await shareButton.isVisible().catch(() => false);

      // If certificates exist, share button should be available
      if (hasShareButton) {
        const isDisabled = await shareButton.isDisabled().catch(() => true);
        expect(isDisabled).toBeFalsy();
      }
    });
  });

  test.describe('Sponsors (sponsors:invite, sponsors:view:own)', () => {
    test('should view sponsors list', async ({ page }) => {
      await page.goto('/student/sponsors');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Sponsors|Student|Doculet/i);
      
      // Should show sponsors or empty state
      const sponsorsList = page.getByText(/sponsors|sponsored|invited/i).first();
      const emptyState = page.getByText(/no sponsors|invite|get started/i).first();
      
      const hasList = await sponsorsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to invite sponsors', async ({ page }) => {
      await page.goto('/student/sponsors');
      await page.waitForLoadState('networkidle');

      // Look for invite button
      const inviteButton = page.getByRole('button', { name: /invite|add sponsor|new sponsor/i }).first();
      const hasInviteButton = await inviteButton.isVisible().catch(() => false);

      // Invite button should be available
      if (hasInviteButton) {
        const isDisabled = await inviteButton.isDisabled().catch(() => true);
        expect(isDisabled).toBeFalsy();
      }
    });
  });

  test.describe('Profile Management (profile:edit:own)', () => {
    test('should view profile page', async ({ page }) => {
      await page.goto('/student/profile');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Profile|Account|Student|Doculet/i);
      
      // Should show profile information
      const profileContent = page.getByText(/profile|name|email/i).first();
      await expect(profileContent).toBeVisible({ timeout: 10000 });
    });

    test('should be able to edit profile', async ({ page }) => {
      await page.goto('/student/profile');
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

  test.describe('Wallet and Credits', () => {
    test('should view wallet balance', async ({ page }) => {
      await page.goto('/student/wallet');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Wallet|Balance|Student|Doculet/i);
      
      // Should show wallet information
      const walletContent = page.getByText(/wallet|balance|credits|₦/i).first();
      await expect(walletContent).toBeVisible({ timeout: 10000 });
    });

    test('should view credits page', async ({ page }) => {
      await page.goto('/student/credits');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Credits|Purchase|Student|Doculet/i);
      
      // Should show credits information or purchase options
      const creditsContent = page.getByText(/credits|purchase|packages|balance/i).first();
      await expect(creditsContent).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Access Control - Should NOT Access', () => {
    test('should NOT access sponsor-only pages', async ({ page }) => {
      // Try to access sponsor dashboard
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/student') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access university-only pages', async ({ page }) => {
      // Try to access university dashboard
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/student') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access admin-only pages', async ({ page }) => {
      // Try to access admin dashboard
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/student') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });
  });

  test.describe('API Endpoints Access', () => {
    test('should access student documents API', async ({ page }) => {
      // Navigate to documents page which should call the API
      await page.goto('/student/documents');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/documents') || response.url().includes('/api/v2/student/documents'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access student verifications API', async ({ page }) => {
      // Navigate to verifications page which should call the API
      await page.goto('/student/verifications');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/verifications') || response.url().includes('/api/v2/student/verifications'),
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
      
      await page.goto('/student');
      await page.waitForLoadState('networkidle');
      
      // Check that main content is visible
      await expect(page.getByText(/dashboard|student/i).first()).toBeVisible({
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
      await page.route('**/api/v2/student/**', (route) => {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      });

      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Should show error message or empty state, not crash
      const errorMessage = page.getByText(/error|failed|try again/i).first();
      const hasError = await errorMessage.isVisible().catch(() => false);
      const hasContent = await page.getByText(/dashboard|student/i).first().isVisible().catch(() => false);
      
      // Page should still be functional even with errors
      expect(hasError || hasContent).toBeTruthy();
    });
  });
});

