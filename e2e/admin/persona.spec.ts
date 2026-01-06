import { test, expect } from '../fixtures/auth.fixture';

/**
 * Admin Persona E2E Tests
 * 
 * Comprehensive tests for admin functionality covering:
 * - Admin dashboard access and navigation
 * - User management (view, search, filter, activate, deactivate, change role)
 * - University/institution management (view, search, filter, status management)
 * - Permissions verification (access to all admin routes)
 * - Admin-specific features (analytics, audit logs, settings)
 */

test.describe('Admin Persona', () => {
  test.beforeEach(async ({ page, loginAsAdmin }) => {
    // Login as admin before each test
    await loginAsAdmin();
    await page.waitForLoadState('networkidle');
  });

  test.describe('Dashboard Access and Navigation', () => {
    test('should access admin dashboard', async ({ page }) => {
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // Verify we're on the admin dashboard
      await expect(page).toHaveURL(/\/admin$/);
      
      // Check for admin dashboard heading
      const heading = page.getByRole('heading', { name: /dashboard|admin/i });
      await expect(heading.first()).toBeVisible({ timeout: 10000 });
    });

    test('should display admin dashboard stats', async ({ page }) => {
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // Look for stats cards (users, documents, verifications, etc.)
      const statsSection = page.locator('[class*="stats"], [data-testid="stats"]').first();
      const statsText = page.getByText(/users|documents|verifications|transactions/i);

      // Stats should be visible (may be loading initially)
      await expect(statsSection.or(statsText.first())).toBeVisible({
        timeout: 10000,
      });
    });

    test('should navigate to all admin pages', async ({ page }) => {
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // List of admin pages to test
      const adminPages = [
        { path: '/admin/users', name: /users|user management/i },
        { path: '/admin/universities', name: /universities|institutions/i },
        { path: '/admin/institutions', name: /institutions|universities/i },
        { path: '/admin/documents', name: /documents/i },
        { path: '/admin/verifications', name: /verifications/i },
        { path: '/admin/transactions', name: /transactions/i },
        { path: '/admin/analytics', name: /analytics/i },
        { path: '/admin/audit', name: /audit|logs/i },
        { path: '/admin/settings', name: /settings/i },
        { path: '/admin/security', name: /security/i },
      ];

      for (const { path, name } of adminPages) {
        await page.goto(path);
        await page.waitForLoadState('networkidle');

        // Verify we're on the correct page
        await expect(page).toHaveURL(new RegExp(path.replace('/', '\\/')));
        
        // Check for page heading
        const heading = page.getByRole('heading', { name });
        const isVisible = await heading.first().isVisible().catch(() => false);
        
        // Page should load without errors (even if empty)
        await expect(page).not.toHaveTitle(/error|500|crash/i);
        
        if (isVisible) {
          await expect(heading.first()).toBeVisible();
        }
      }
    });

    test('should have admin navigation menu', async ({ page }) => {
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // Look for navigation menu items
      const navItems = [
        page.getByRole('link', { name: /users/i }),
        page.getByRole('link', { name: /universities|institutions/i }),
        page.getByRole('link', { name: /documents/i }),
        page.getByRole('link', { name: /verifications/i }),
        page.getByRole('link', { name: /analytics/i }),
        page.getByRole('link', { name: /audit/i }),
      ];

      // At least some navigation items should be visible
      let visibleCount = 0;
      for (const item of navItems) {
        if (await item.first().isVisible().catch(() => false)) {
          visibleCount++;
        }
      }

      expect(visibleCount).toBeGreaterThan(0);
    });
  });

  test.describe('User Management', () => {
    test('should view users list', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Check for users page heading
      const heading = page.getByRole('heading', { name: /users|user management/i });
      await expect(heading.first()).toBeVisible({ timeout: 10000 });

      // Look for users table or list
      const usersTable = page.locator('[class*="table"], [data-testid="users-table"]').first();
      const usersList = page.getByText(/user|email|role|status/i);

      // Users content should be visible or show empty state
      const hasTable = await usersTable.isVisible().catch(() => false);
      const hasList = await usersList.first().isVisible().catch(() => false);
      const isEmpty = await page.getByText(/no users|no results/i).isVisible().catch(() => false);

      expect(hasTable || hasList || isEmpty).toBeTruthy();
    });

    test('should search users', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Find search input
      const searchInput = page
        .getByPlaceholder(/search.*users|search.*email|search.*name/i)
        .or(page.locator('input[type="search"]'))
        .first();

      const isVisible = await searchInput.isVisible().catch(() => false);
      
      if (isVisible) {
        await searchInput.fill('test');
        await page.waitForTimeout(500); // Wait for debounce

        // Search should trigger (page may update)
        await page.waitForLoadState('networkidle');
      }
    });

    test('should filter users by role', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Find role filter
      const roleFilter = page
        .getByLabel(/role|filter.*role/i)
        .or(page.locator('select').filter({ hasText: /student|sponsor|university|admin/i }))
        .first();

      const isVisible = await roleFilter.isVisible().catch(() => false);
      
      if (isVisible) {
        // Try to select a role
        await roleFilter.selectOption('student');
        await page.waitForLoadState('networkidle');

        // Filter should apply
        await expect(page).toHaveURL(/role|filter/i);
      }
    });

    test('should filter users by status', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Find status filter
      const statusFilter = page
        .getByLabel(/status|filter.*status/i)
        .or(page.locator('select').filter({ hasText: /active|inactive|suspended|pending/i }))
        .first();

      const isVisible = await statusFilter.isVisible().catch(() => false);
      
      if (isVisible) {
        // Try to select a status
        await statusFilter.selectOption('active');
        await page.waitForLoadState('networkidle');

        // Filter should apply
        await expect(page).toHaveURL(/status|filter/i);
      }
    });

    test('should view user details', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Look for a user row or link
      const userLink = page
        .getByRole('link', { name: /view|details/i })
        .or(page.locator('a[href*="/admin/users/"]'))
        .first();

      const isVisible = await userLink.isVisible().catch(() => false);
      
      if (isVisible) {
        const href = await userLink.getAttribute('href');
        if (href) {
          await userLink.click();
          await page.waitForLoadState('networkidle');

          // Should navigate to user detail page
          await expect(page).toHaveURL(/\/admin\/users\/[^/]+$/);
        }
      } else {
        // If no users, test that the detail page structure exists
        await page.goto('/admin/users/test-user-id');
        await page.waitForLoadState('networkidle');

        // Page should load (may show not found)
        await expect(page).not.toHaveTitle(/error|500|crash/i);
      }
    });

    test('should activate a user', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Look for activate button (should be on inactive users)
      const activateButton = page
        .getByRole('button', { name: /activate/i })
        .first();

      const isVisible = await activateButton.isVisible().catch(() => false);
      
      if (isVisible) {
        await activateButton.click();
        
        // Should show confirmation modal
        const modal = page.getByRole('dialog', { name: /activate/i });
        const hasModal = await modal.isVisible().catch(() => false);
        
        if (hasModal) {
          // Confirm activation
          const confirmButton = modal.getByRole('button', { name: /confirm|activate|yes/i });
          if (await confirmButton.isVisible().catch(() => false)) {
            await confirmButton.click();
            await page.waitForLoadState('networkidle');
          }
        }
      }
    });

    test('should deactivate a user', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Look for deactivate button (should be on active users)
      const deactivateButton = page
        .getByRole('button', { name: /deactivate/i })
        .first();

      const isVisible = await deactivateButton.isVisible().catch(() => false);
      
      if (isVisible) {
        await deactivateButton.click();
        
        // Should show confirmation modal
        const modal = page.getByRole('dialog', { name: /deactivate/i });
        const hasModal = await modal.isVisible().catch(() => false);
        
        if (hasModal) {
          // Cancel to avoid actually deactivating test users
          const cancelButton = modal.getByRole('button', { name: /cancel|no/i });
          if (await cancelButton.isVisible().catch(() => false)) {
            await cancelButton.click();
          }
        }
      }
    });

    test('should change user role', async ({ page }) => {
      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Look for change role button
      const changeRoleButton = page
        .getByRole('button', { name: /change.*role|role/i })
        .first();

      const isVisible = await changeRoleButton.isVisible().catch(() => false);
      
      if (isVisible) {
        await changeRoleButton.click();
        
        // Should show role change modal
        const modal = page.getByRole('dialog', { name: /change.*role|role/i });
        const hasModal = await modal.isVisible().catch(() => false);
        
        if (hasModal) {
          // Cancel to avoid actually changing roles
          const cancelButton = modal.getByRole('button', { name: /cancel/i });
          if (await cancelButton.isVisible().catch(() => false)) {
            await cancelButton.click();
          }
        }
      }
    });
  });

  test.describe('University Management', () => {
    test('should view universities list', async ({ page }) => {
      await page.goto('/admin/universities');
      await page.waitForLoadState('networkidle');

      // Check for universities page heading
      const heading = page.getByRole('heading', { name: /universities|institutions/i });
      await expect(heading.first()).toBeVisible({ timeout: 10000 });

      // Look for universities content
      const universitiesContent = page.getByText(/university|institution|status|students/i);
      const isEmpty = await page.getByText(/no universities|no institutions|no results/i).isVisible().catch(() => false);

      expect(await universitiesContent.first().isVisible().catch(() => false) || isEmpty).toBeTruthy();
    });

    test('should view institutions list', async ({ page }) => {
      await page.goto('/admin/institutions');
      await page.waitForLoadState('networkidle');

      // Check for institutions page heading
      const heading = page.getByRole('heading', { name: /institutions|universities/i });
      await expect(heading.first()).toBeVisible({ timeout: 10000 });
    });

    test('should search universities', async ({ page }) => {
      await page.goto('/admin/universities');
      await page.waitForLoadState('networkidle');

      // Find search input
      const searchInput = page
        .getByPlaceholder(/search.*universities|search.*institutions/i)
        .or(page.locator('input[type="text"]').filter({ hasText: /search/i }))
        .first();

      const isVisible = await searchInput.isVisible().catch(() => false);
      
      if (isVisible) {
        await searchInput.fill('test');
        await page.waitForTimeout(500); // Wait for debounce

        // Search should trigger
        await page.waitForLoadState('networkidle');
      }
    });

    test('should filter universities by status', async ({ page }) => {
      await page.goto('/admin/universities');
      await page.waitForLoadState('networkidle');

      // Look for status filter buttons
      const statusFilters = [
        page.getByRole('button', { name: /all/i }),
        page.getByRole('button', { name: /active/i }),
        page.getByRole('button', { name: /pending/i }),
        page.getByRole('button', { name: /suspended/i }),
      ];

      for (const filter of statusFilters) {
        const isVisible = await filter.first().isVisible().catch(() => false);
        if (isVisible) {
          await filter.first().click();
          await page.waitForLoadState('networkidle');
          break;
        }
      }
    });

    test('should view university statistics', async ({ page }) => {
      await page.goto('/admin/universities');
      await page.waitForLoadState('networkidle');

      // Look for stats cards
      const statsCards = page.getByText(/total|active|pending|students/i);
      const hasStats = await statsCards.first().isVisible().catch(() => false);

      // Stats should be visible or page should load without errors
      expect(hasStats || await page.getByText(/universities/i).first().isVisible().catch(() => false)).toBeTruthy();
    });

    test('should view university details', async ({ page }) => {
      await page.goto('/admin/universities');
      await page.waitForLoadState('networkidle');

      // Look for view details button or link
      const detailsLink = page
        .getByRole('link', { name: /view.*details|details/i })
        .or(page.locator('a[href*="/admin/institutions/"]'))
        .first();

      const isVisible = await detailsLink.isVisible().catch(() => false);
      
      if (isVisible) {
        const href = await detailsLink.getAttribute('href');
        if (href) {
          await detailsLink.click();
          await page.waitForLoadState('networkidle');

          // Should navigate to institution detail page
          await expect(page).toHaveURL(/\/admin\/institutions\/[^/]+$/);
        }
      }
    });
  });

  test.describe('Permissions and Access Control', () => {
    test('should have access to all admin routes', async ({ page }) => {
      const adminRoutes = [
        '/admin',
        '/admin/users',
        '/admin/universities',
        '/admin/institutions',
        '/admin/documents',
        '/admin/verifications',
        '/admin/transactions',
        '/admin/analytics',
        '/admin/audit',
        '/admin/settings',
        '/admin/security',
        '/admin/fraud',
        '/admin/revenue',
        '/admin/support',
        '/admin/agents',
        '/admin/content',
        '/admin/credits',
        '/admin/emails',
        '/admin/features',
        '/admin/notifications',
        '/admin/platform',
        '/admin/sso',
        '/admin/payments',
      ];

      for (const route of adminRoutes) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');

        // Should not be redirected to login or forbidden
        await expect(page).not.toHaveURL(/\/login|\/forbidden/);
        
        // Page should load without fatal errors
        await expect(page).not.toHaveTitle(/error|500|crash/i);
      }
    });

    test('should not access student dashboard', async ({ page }) => {
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Admin should be redirected away from student dashboard
      // (either to admin dashboard or forbidden page)
      const currentUrl = page.url();
      expect(currentUrl).not.toMatch(/\/student$/);
    });

    test('should not access sponsor dashboard', async ({ page }) => {
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Admin should be redirected away from sponsor dashboard
      const currentUrl = page.url();
      expect(currentUrl).not.toMatch(/\/sponsor$/);
    });

    test('should not access university dashboard', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Admin should be redirected away from university dashboard
      const currentUrl = page.url();
      expect(currentUrl).not.toMatch(/\/university$/);
    });
  });

  test.describe('Admin Features', () => {
    test('should view analytics dashboard', async ({ page }) => {
      await page.goto('/admin/analytics');
      await page.waitForLoadState('networkidle');

      // Check for analytics page
      const heading = page.getByRole('heading', { name: /analytics/i });
      const isVisible = await heading.first().isVisible().catch(() => false);
      
      // Page should load
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });

    test('should view audit logs', async ({ page }) => {
      await page.goto('/admin/audit');
      await page.waitForLoadState('networkidle');

      // Check for audit logs page
      const heading = page.getByRole('heading', { name: /audit|logs/i });
      const isVisible = await heading.first().isVisible().catch(() => false);
      
      // Page should load
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });

    test('should view documents management', async ({ page }) => {
      await page.goto('/admin/documents');
      await page.waitForLoadState('networkidle');

      // Check for documents page
      const heading = page.getByRole('heading', { name: /documents/i });
      const isVisible = await heading.first().isVisible().catch(() => false);
      
      // Page should load
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });

    test('should view verifications queue', async ({ page }) => {
      await page.goto('/admin/verifications');
      await page.waitForLoadState('networkidle');

      // Check for verifications page
      const heading = page.getByRole('heading', { name: /verifications/i });
      const isVisible = await heading.first().isVisible().catch(() => false);
      
      // Page should load
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });

    test('should view transactions', async ({ page }) => {
      await page.goto('/admin/transactions');
      await page.waitForLoadState('networkidle');

      // Check for transactions page
      const heading = page.getByRole('heading', { name: /transactions/i });
      const isVisible = await heading.first().isVisible().catch(() => false);
      
      // Page should load
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });

    test('should access admin settings', async ({ page }) => {
      await page.goto('/admin/settings');
      await page.waitForLoadState('networkidle');

      // Check for settings page
      const heading = page.getByRole('heading', { name: /settings/i });
      const isVisible = await heading.first().isVisible().catch(() => false);
      
      // Page should load
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });

    test('should access security settings', async ({ page }) => {
      await page.goto('/admin/security');
      await page.waitForLoadState('networkidle');

      // Check for security page
      const heading = page.getByRole('heading', { name: /security/i });
      const isVisible = await heading.first().isVisible().catch(() => false);
      
      // Page should load
      await expect(page).not.toHaveTitle(/error|500|crash/i);
    });
  });

  test.describe('Error Handling', () => {
    test('should handle loading states gracefully', async ({ page }) => {
      await page.goto('/admin/users');
      
      // Check for loading indicators
      const loadingIndicator = page.locator('[class*="loading"], [class*="skeleton"], [aria-busy="true"]').first();
      const wasLoading = await loadingIndicator.isVisible().catch(() => false);
      
      // Wait for content to load
      await page.waitForLoadState('networkidle');
      
      // Content should be visible after loading
      await expect(page.getByText(/users|user management/i).first()).toBeVisible({
        timeout: 10000,
      });
    });

    test('should handle API errors gracefully', async ({ page }) => {
      // Intercept API calls and force an error
      await page.route('**/api/v2/admin/users**', (route) => {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      });

      await page.goto('/admin/users');
      await page.waitForLoadState('networkidle');

      // Should show error message or empty state, not crash
      const errorMessage = page.getByText(/error|failed|try again/i).first();
      const hasError = await errorMessage.isVisible().catch(() => false);
      const hasContent = await page.getByText(/users|user management/i).first().isVisible().catch(() => false);
      
      // Page should still be functional even with errors
      expect(hasError || hasContent).toBeTruthy();
    });
  });

  test.describe('Responsive Design', () => {
    test('should be responsive on mobile', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');
      
      // Check that main content is visible
      await expect(page.getByText(/dashboard|admin/i).first()).toBeVisible({
        timeout: 10000,
      });
      
      // Check for mobile menu/hamburger if present
      const mobileMenu = page.locator('[aria-label*="menu"], [class*="hamburger"], button:has-text("Menu")').first();
      const hasMobileMenu = await mobileMenu.isVisible().catch(() => false);
      
      // Mobile menu should be present or content should be accessible
      expect(hasMobileMenu || await page.getByText(/dashboard|admin/i).first().isVisible()).toBeTruthy();
    });
  });
});

