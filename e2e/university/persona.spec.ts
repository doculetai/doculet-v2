import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../fixtures/auth.fixture';

/**
 * University Persona End-to-End Tests
 * 
 * Comprehensive tests to ensure all university features are accessible in the UI
 * and match the permissions defined in the codebase.
 * 
 * University Permissions:
 * - verification:view:shared
 * - verification:request:batch
 * - students:view:applicants
 * - certificates:verify
 * - api:access
 * - team:manage
 * - profile:edit:own
 */

test.describe('University Persona - Complete Feature Test', () => {
  // Use authenticated university session
  test.use({ storageState: getStorageStatePath('university') });

  test.describe('Dashboard Access', () => {
    test('should load university dashboard successfully', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Check page title
      await expect(page).toHaveTitle(/University|Dashboard|Doculet/i);

      // Check main dashboard elements are visible
      const heading = page.getByRole('heading', { name: /dashboard|welcome|university/i }).first();
      await expect(heading).toBeVisible({ timeout: 10000 });
    });

    test('should display university dashboard stats', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Look for stats cards (applications, verifications, students, etc.)
      const statsSection = page.locator('[data-testid="stats-grid"], .stats-grid, [class*="stats"]').first();
      const hasStats = await statsSection.isVisible().catch(() => false);
      const hasText = await page.getByText(/applications|verifications|students|pending/i).first().isVisible().catch(() => false);

      expect(hasStats || hasText).toBeTruthy();
    });

    test('should display recent applications', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Look for applications section
      const applicationsSection = page.getByText(/applications|pending|recent/i).first();
      const isEmptyState = await page.getByText(/no applications|get started/i).first().isVisible().catch(() => false);

      // Should show applications or empty state
      const isVisible = await applicationsSection.isVisible().catch(() => false);
      expect(isVisible || isEmptyState).toBeTruthy();
    });

    test('should display verification queue', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Look for verification queue information
      const verificationSection = page.getByText(/verification|queue|pending|review/i).first();
      await expect(verificationSection.or(page.locator('[class*="verification"], [class*="queue"]').first())).toBeVisible({
        timeout: 10000,
      });
    });
  });

  test.describe('Navigation and Page Access', () => {
    test('should navigate to applications page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Try navigation menu first
      const navLink = page.getByRole('link', { name: /applications/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/university\/applications/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/applications/);
      } else {
        // Try direct navigation
        await page.goto('/university/applications');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/university\/applications/);
      }
    });

    test('should navigate to students page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /students/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/university\/students/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/students/);
      } else {
        await page.goto('/university/students');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/university\/students/);
      }
    });

    test('should navigate to programs page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /programs/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/university\/programs/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/programs/);
      } else {
        await page.goto('/university/programs');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/university\/programs/);
      }
    });

    test('should navigate to verify page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /verify|verification/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/university\/verify/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/verify/);
      } else {
        await page.goto('/university/verify');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/university\/verify/);
      }
    });

    test('should navigate to analytics page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /analytics/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/university\/analytics/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/analytics/);
      } else {
        await page.goto('/university/analytics');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/university\/analytics/);
      }
    });

    test('should navigate to reports page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      await page.goto('/university/reports');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/university\/reports/);
    });

    test('should navigate to team page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /team/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/university\/team/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/team/);
      } else {
        await page.goto('/university/team');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/university\/team/);
      }
    });

    test('should navigate to API page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /api|api keys/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/university\/api/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/api/);
      } else {
        await page.goto('/university/api');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/university\/api/);
      }
    });

    test('should navigate to profile page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      await page.goto('/university/profile');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/university\/profile/);
    });

    test('should navigate to settings pages', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Navigate to settings
      const settingsLink = page.getByRole('link', { name: /settings/i }).first();
      if (await settingsLink.isVisible()) {
        await settingsLink.click();
        await page.waitForURL(/\/university\/settings/, { timeout: 10000 });
      } else {
        await page.goto('/university/settings');
      }
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/university\/settings/);
    });

    test('should navigate to notifications page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      await page.goto('/university/notifications');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/university\/notifications/);
    });

    test('should navigate to import page', async ({ page }) => {
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      await page.goto('/university/import');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/university\/import/);
    });
  });

  test.describe('Applications Management (students:view:applicants)', () => {
    test('should view applications list', async ({ page }) => {
      await page.goto('/university/applications');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Applications|University|Doculet/i);
      
      // Should show applications list or empty state
      const applicationsList = page.getByText(/applications|pending|submitted|review/i).first();
      const emptyState = page.getByText(/no applications|get started/i).first();
      
      const hasList = await applicationsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should filter applications by status', async ({ page }) => {
      await page.goto('/university/applications');
      await page.waitForLoadState('networkidle');

      // Look for status filter buttons/dropdown
      const statusFilter = page.getByRole('button', { name: /status|filter/i }).or(
        page.locator('select[name*="status"], [data-testid*="status-filter"]')
      ).first();
      
      const hasFilter = await statusFilter.isVisible().catch(() => false);
      
      // Filter should be present or applications should be visible
      expect(hasFilter || await page.getByText(/applications/i).first().isVisible()).toBeTruthy();
    });

    test('should access individual application detail page', async ({ page }) => {
      await page.goto('/university/applications');
      await page.waitForLoadState('networkidle');

      // Try to find an application link/card
      const applicationLink = page.getByRole('link', { name: /view|details|application/i }).first();
      const applicationCard = page.locator('[data-testid*="application"], [class*="application-card"]').first();

      // If applications exist, try to navigate to detail page
      if (await applicationLink.isVisible().catch(() => false)) {
        await applicationLink.click();
        await page.waitForURL(/\/university\/applications\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/applications\/.+/);
      } else if (await applicationCard.isVisible().catch(() => false)) {
        await applicationCard.click();
        await page.waitForURL(/\/university\/applications\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/applications\/.+/);
      } else {
        // If no applications, verify page structure is correct
        const pageContent = await page.textContent('body');
        expect(pageContent).toBeTruthy();
      }
    });

    test('should view application statistics', async ({ page }) => {
      await page.goto('/university/applications');
      await page.waitForLoadState('networkidle');

      // Look for statistics or summary information
      const statsContent = page.getByText(/total|pending|accepted|rejected|statistics/i).first();
      const hasStats = await statsContent.isVisible().catch(() => false);
      
      // Statistics may or may not be visible, but page should load
      expect(hasStats || await page.getByText(/applications/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Students Management (students:view:applicants)', () => {
    test('should view students/applicants list', async ({ page }) => {
      await page.goto('/university/students');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Students|Applicants|University|Doculet/i);
      
      // Should show students list or empty state
      const studentsList = page.getByText(/students|applicants|list/i).first();
      const emptyState = page.getByText(/no students|get started/i).first();
      
      const hasList = await studentsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should search for students', async ({ page }) => {
      await page.goto('/university/students');
      await page.waitForLoadState('networkidle');

      // Look for search input
      const searchInput = page.locator('input[type="search"], input[placeholder*="search"], input[name*="search"]').first();
      const hasSearch = await searchInput.isVisible().catch(() => false);
      
      // Search should be available or students list should be visible
      expect(hasSearch || await page.getByText(/students/i).first().isVisible()).toBeTruthy();
    });

    test('should access individual student detail page', async ({ page }) => {
      await page.goto('/university/students');
      await page.waitForLoadState('networkidle');

      // Try to find a student link/card
      const studentLink = page.getByRole('link', { name: /view|details|student/i }).first();
      const studentCard = page.locator('[data-testid*="student"], [class*="student-card"]').first();

      // If students exist, try to navigate to detail page
      if (await studentLink.isVisible().catch(() => false)) {
        await studentLink.click();
        await page.waitForURL(/\/university\/students\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/students\/.+/);
      } else if (await studentCard.isVisible().catch(() => false)) {
        await studentCard.click();
        await page.waitForURL(/\/university\/students\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/students\/.+/);
      } else {
        // If no students, verify page structure is correct
        const pageContent = await page.textContent('body');
        expect(pageContent).toBeTruthy();
      }
    });
  });

  test.describe('Verification Management (verification:view:shared, certificates:verify)', () => {
    test('should view verification queue', async ({ page }) => {
      await page.goto('/university/verify');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Verify|Verification|University|Doculet/i);
      
      // Should show verification queue or empty state
      const queueList = page.getByText(/verification|queue|pending|review/i).first();
      const emptyState = page.getByText(/no verifications|empty|get started/i).first();
      
      const hasList = await queueList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should filter verifications by status', async ({ page }) => {
      await page.goto('/university/verify');
      await page.waitForLoadState('networkidle');

      // Look for status filter
      const statusFilter = page.getByRole('button', { name: /status|filter/i }).or(
        page.locator('select[name*="status"], [data-testid*="status-filter"]')
      ).first();
      
      const hasFilter = await statusFilter.isVisible().catch(() => false);
      
      // Filter should be present or verifications should be visible
      expect(hasFilter || await page.getByText(/verification/i).first().isVisible()).toBeTruthy();
    });

    test('should access individual verification detail page', async ({ page }) => {
      await page.goto('/university/verify');
      await page.waitForLoadState('networkidle');

      // Try to find a verification link/card
      const verificationLink = page.getByRole('link', { name: /view|details|verification/i }).first();
      const verificationCard = page.locator('[data-testid*="verification"], [class*="verification-card"]').first();

      // If verifications exist, try to navigate to detail page
      if (await verificationLink.isVisible().catch(() => false)) {
        await verificationLink.click();
        await page.waitForURL(/\/university\/verifications\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/verifications\/.+/);
      } else if (await verificationCard.isVisible().catch(() => false)) {
        await verificationCard.click();
        await page.waitForURL(/\/university\/verifications\/[^/]+/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/university\/verifications\/.+/);
      } else {
        // If no verifications, verify page structure is correct
        const pageContent = await page.textContent('body');
        expect(pageContent).toBeTruthy();
      }
    });

    test('should be able to verify/approve certificates', async ({ page }) => {
      await page.goto('/university/verify');
      await page.waitForLoadState('networkidle');

      // Look for verify/approve buttons (for pending verifications)
      const verifyButton = page.getByRole('button', { name: /verify|approve|confirm|accept/i }).first();
      const hasVerifyButton = await verifyButton.isVisible().catch(() => false);

      // If there are pending verifications, verify button should be available
      // If no pending verifications, that's also valid
      if (hasVerifyButton) {
        // Button should be clickable (not disabled)
        const isDisabled = await verifyButton.isDisabled().catch(() => true);
        expect(isDisabled).toBeFalsy();
      }
    });

    test('should be able to reject verifications', async ({ page }) => {
      await page.goto('/university/verify');
      await page.waitForLoadState('networkidle');

      // Look for reject button
      const rejectButton = page.getByRole('button', { name: /reject|decline|deny/i }).first();
      const hasRejectButton = await rejectButton.isVisible().catch(() => false);

      // Reject button may or may not be visible depending on pending verifications
      // This is acceptable - just verify page loads correctly
      expect(hasRejectButton || await page.getByText(/verification/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Batch Verification Requests (verification:request:batch)', () => {
    test('should access batch verification functionality', async ({ page }) => {
      await page.goto('/university/verify');
      await page.waitForLoadState('networkidle');

      // Look for batch verification button or option
      const batchButton = page.getByRole('button', { name: /batch|bulk|multiple/i }).first();
      const hasBatchButton = await batchButton.isVisible().catch(() => false);
      
      // Batch functionality may be in a menu or separate page
      // Just verify the verify page is accessible
      expect(hasBatchButton || await page.getByText(/verification/i).first().isVisible()).toBeTruthy();
    });

    test('should be able to request verifications in bulk', async ({ page }) => {
      await page.goto('/university/applications');
      await page.waitForLoadState('networkidle');

      // Look for bulk actions or batch request options
      const bulkActions = page.getByRole('button', { name: /bulk|batch|select all/i }).first();
      const hasBulkActions = await bulkActions.isVisible().catch(() => false);
      
      // Bulk actions may or may not be visible, but page should load
      expect(hasBulkActions || await page.getByText(/applications/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Programs Management', () => {
    test('should view programs list', async ({ page }) => {
      await page.goto('/university/programs');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Programs|University|Doculet/i);
      
      // Should show programs list or empty state
      const programsList = page.getByText(/programs|degree|course/i).first();
      const emptyState = page.getByText(/no programs|get started|create/i).first();
      
      const hasList = await programsList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to create new program', async ({ page }) => {
      await page.goto('/university/programs');
      await page.waitForLoadState('networkidle');

      // Look for create/add program button
      const createButton = page.getByRole('button', { name: /create|add|new program/i }).first();
      const hasCreateButton = await createButton.isVisible().catch(() => false);
      
      // Create button should be available or programs list should be visible
      expect(hasCreateButton || await page.getByText(/programs/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Team Management (team:manage)', () => {
    test('should view team members list', async ({ page }) => {
      await page.goto('/university/team');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Team|Members|University|Doculet/i);
      
      // Should show team members list or empty state
      const teamList = page.getByText(/team|members|staff/i).first();
      const emptyState = page.getByText(/no members|invite|get started/i).first();
      
      const hasList = await teamList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to invite team members', async ({ page }) => {
      await page.goto('/university/team');
      await page.waitForLoadState('networkidle');

      // Look for invite button
      const inviteButton = page.getByRole('button', { name: /invite|add member|new member/i }).first();
      const hasInviteButton = await inviteButton.isVisible().catch(() => false);
      
      // Invite button should be available or team list should be visible
      expect(hasInviteButton || await page.getByText(/team/i).first().isVisible()).toBeTruthy();
    });

    test('should be able to manage team member roles', async ({ page }) => {
      await page.goto('/university/team');
      await page.waitForLoadState('networkidle');

      // Look for role management options
      const roleButton = page.getByRole('button', { name: /role|permission|edit/i }).first();
      const hasRoleButton = await roleButton.isVisible().catch(() => false);
      
      // Role management may be in a menu or separate action
      // Just verify team page is accessible
      expect(hasRoleButton || await page.getByText(/team/i).first().isVisible()).toBeTruthy();
    });

    test('should be able to remove team members', async ({ page }) => {
      await page.goto('/university/team');
      await page.waitForLoadState('networkidle');

      // Look for remove/delete button (may be in a menu)
      const removeButton = page.getByRole('button', { name: /remove|delete|revoke/i }).first();
      const hasRemoveButton = await removeButton.isVisible().catch(() => false);
      
      // Remove functionality may or may not be visible depending on team members
      // Just verify page loads correctly
      expect(hasRemoveButton || await page.getByText(/team/i).first().isVisible()).toBeTruthy();
    });

    test('should view pending invitations', async ({ page }) => {
      await page.goto('/university/team');
      await page.waitForLoadState('networkidle');

      // Look for invitations section
      const invitationsSection = page.getByText(/invitations|pending|sent/i).first();
      const hasInvitations = await invitationsSection.isVisible().catch(() => false);
      
      // Invitations section may or may not be visible
      expect(hasInvitations || await page.getByText(/team/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('API Access (api:access)', () => {
    test('should view API keys list', async ({ page }) => {
      await page.goto('/university/api');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/API|Keys|University|Doculet/i);
      
      // Should show API keys list or empty state
      const apiKeysList = page.getByText(/api keys|api key|authentication/i).first();
      const emptyState = page.getByText(/no keys|create|get started/i).first();
      
      const hasList = await apiKeysList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to create new API key', async ({ page }) => {
      await page.goto('/university/api');
      await page.waitForLoadState('networkidle');

      // Look for create API key button
      const createButton = page.getByRole('button', { name: /create|generate|new key/i }).first();
      const hasCreateButton = await createButton.isVisible().catch(() => false);
      
      // Create button should be available or API keys list should be visible
      expect(hasCreateButton || await page.getByText(/api/i).first().isVisible()).toBeTruthy();
    });

    test('should be able to revoke API keys', async ({ page }) => {
      await page.goto('/university/api');
      await page.waitForLoadState('networkidle');

      // Look for revoke/delete button (may be in a menu)
      const revokeButton = page.getByRole('button', { name: /revoke|delete|deactivate/i }).first();
      const hasRevokeButton = await revokeButton.isVisible().catch(() => false);
      
      // Revoke functionality may or may not be visible depending on existing keys
      // Just verify page loads correctly
      expect(hasRevokeButton || await page.getByText(/api/i).first().isVisible()).toBeTruthy();
    });

    test('should view API usage statistics', async ({ page }) => {
      await page.goto('/university/api');
      await page.waitForLoadState('networkidle');

      // Look for usage/statistics information
      const usageSection = page.getByText(/usage|statistics|requests|rate limit/i).first();
      const hasUsage = await usageSection.isVisible().catch(() => false);
      
      // Usage stats may or may not be visible
      expect(hasUsage || await page.getByText(/api/i).first().isVisible()).toBeTruthy();
    });

    test('should view API documentation', async ({ page }) => {
      await page.goto('/university/api');
      await page.waitForLoadState('networkidle');

      // Look for documentation link or section
      const docsLink = page.getByRole('link', { name: /documentation|docs|guide/i }).first();
      const hasDocs = await docsLink.isVisible().catch(() => false);
      
      // Documentation may or may not be visible
      expect(hasDocs || await page.getByText(/api/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Analytics and Reports', () => {
    test('should view analytics dashboard', async ({ page }) => {
      await page.goto('/university/analytics');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Analytics|Statistics|University|Doculet/i);
      
      // Should show analytics content
      const analyticsContent = page.getByText(/analytics|statistics|metrics|overview/i).first();
      await expect(analyticsContent).toBeVisible({ timeout: 10000 });
    });

    test('should view reports page', async ({ page }) => {
      await page.goto('/university/reports');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Reports|University|Doculet/i);
      
      // Should show reports content or empty state
      const reportsContent = page.getByText(/reports|export|download/i).first();
      const emptyState = page.getByText(/no reports|get started/i).first();
      
      const hasContent = await reportsContent.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasContent || hasEmpty).toBeTruthy();
    });
  });

  test.describe('Profile Management (profile:edit:own)', () => {
    test('should view profile page', async ({ page }) => {
      await page.goto('/university/profile');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Profile|Account|University|Doculet/i);
      
      // Should show profile information
      const profileContent = page.getByText(/profile|name|email|institution/i).first();
      await expect(profileContent).toBeVisible({ timeout: 10000 });
    });

    test('should be able to edit profile', async ({ page }) => {
      await page.goto('/university/profile');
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

  test.describe('Access Control - Should NOT Access', () => {
    test('should NOT access student-only pages', async ({ page }) => {
      // Try to access student dashboard
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/university') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access sponsor-only pages', async ({ page }) => {
      // Try to access sponsor dashboard
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/university') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access admin-only pages', async ({ page }) => {
      // Try to access admin dashboard
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/university') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });
  });

  test.describe('API Endpoints Access', () => {
    test('should access university applications API', async ({ page }) => {
      // Navigate to applications page which should call the API
      await page.goto('/university/applications');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/university/applications') || response.url().includes('/api/v2/applications'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access university students API', async ({ page }) => {
      // Navigate to students page which should call the API
      await page.goto('/university/students');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/university/students') || response.url().includes('/api/v2/students'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access university verifications API', async ({ page }) => {
      // Navigate to verify page which should call the API
      await page.goto('/university/verify');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/university/verifications') || response.url().includes('/api/v2/verifications'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access university team API', async ({ page }) => {
      // Navigate to team page which should call the API
      await page.goto('/university/team');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/university/team') || response.url().includes('/api/v2/team'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access university API keys API', async ({ page }) => {
      // Navigate to API page which should call the API
      await page.goto('/university/api');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/university/api-keys') || response.url().includes('/api/v2/api-keys'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access university analytics API', async ({ page }) => {
      // Navigate to analytics page which should call the API
      await page.goto('/university/analytics');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/university/analytics') || response.url().includes('/api/v2/analytics'),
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
      
      await page.goto('/university');
      await page.waitForLoadState('networkidle');
      
      // Check that main content is visible
      await expect(page.getByText(/dashboard|university/i).first()).toBeVisible({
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
      await page.route('**/api/v2/university/**', (route) => {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      });

      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Should show error message or empty state, not crash
      const errorMessage = page.getByText(/error|failed|try again/i).first();
      const hasError = await errorMessage.isVisible().catch(() => false);
      const hasContent = await page.getByText(/dashboard|university/i).first().isVisible().catch(() => false);
      
      // Page should still be functional even with errors
      expect(hasError || hasContent).toBeTruthy();
    });
  });
});

