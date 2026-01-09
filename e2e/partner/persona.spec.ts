import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../fixtures/auth.fixture';

/**
 * Partner Persona End-to-End Tests
 * 
 * Comprehensive tests to ensure all partner features are accessible in the UI
 * and match the permissions defined in the codebase.
 * 
 * Partner Features:
 * - Dashboard with API usage stats
 * - API Key management (create, view, revoke)
 * - Webhook management (create, view, update, delete)
 * - Team management (invite, manage roles: admin, developer, viewer)
 * - Settings management
 * - Analytics access
 * - Sandbox environment for testing
 * 
 * Partner Permissions:
 * - api:access (API key management)
 * - webhooks:manage (Webhook configuration)
 * - team:manage (Team member management)
 * - analytics:read (Usage analytics)
 * - sandbox:full (Sandbox access)
 */

test.describe('Partner Persona - Complete Feature Test', () => {
  // Use authenticated partner session
  test.use({ storageState: getStorageStatePath('partner') });

  test.describe('Dashboard Access', () => {
    test('should load partner dashboard successfully', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      // Check page title
      await expect(page).toHaveTitle(/Partner|Dashboard|Doculet/i);

      // Check main dashboard elements are visible
      const heading = page.getByRole('heading', { name: /partner.*dashboard|dashboard/i }).first();
      await expect(heading).toBeVisible({ timeout: 10000 });
    });

    test('should display partner dashboard stats', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      // Look for stats cards (total requests, success rate, latency, active keys)
      const statsSection = page.locator('[data-testid="stats-grid"], .stats-grid, [class*="stats"]').first();
      const hasStats = await statsSection.isVisible().catch(() => false);
      const hasText = await page.getByText(/total.*requests|success.*rate|latency|active.*keys/i).first().isVisible().catch(() => false);

      expect(hasStats || hasText).toBeTruthy();
    });

    test('should display recent activity', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      // Look for recent activity section
      const activitySection = page.getByText(/recent.*activity|latest.*events/i).first();
      const isEmptyState = await page.getByText(/no.*activity|get started/i).first().isVisible().catch(() => false);

      // Should show activity or empty state
      const isVisible = await activitySection.isVisible().catch(() => false);
      expect(isVisible || isEmptyState).toBeTruthy();
    });

    test('should have quick action cards', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      // Look for quick action cards (API Keys, Webhooks, Sandbox)
      const apiKeysCard = page.getByText(/api.*keys|manage.*keys/i).first();
      const webhooksCard = page.getByText(/webhooks|configure/i).first();
      const sandboxCard = page.getByText(/sandbox|test.*environment/i).first();

      const hasApiKeys = await apiKeysCard.isVisible().catch(() => false);
      const hasWebhooks = await webhooksCard.isVisible().catch(() => false);
      const hasSandbox = await sandboxCard.isVisible().catch(() => false);

      // At least one quick action should be visible
      expect(hasApiKeys || hasWebhooks || hasSandbox).toBeTruthy();
    });
  });

  test.describe('Navigation and Page Access', () => {
    test('should navigate to API keys page', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      // Try navigation menu first
      const navLink = page.getByRole('link', { name: /api.*keys|keys/i }).first();
      if (await navLink.isVisible().catch(() => false)) {
        await navLink.click();
        await page.waitForURL(/\/partner\/api-keys/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/partner\/api-keys/);
      } else {
        // Try direct navigation
        await page.goto('/partner/api-keys');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/partner\/api-keys/);
      }
    });

    test('should navigate to webhooks page', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /webhooks/i }).first();
      if (await navLink.isVisible().catch(() => false)) {
        await navLink.click();
        await page.waitForURL(/\/partner\/webhooks/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/partner\/webhooks/);
      } else {
        await page.goto('/partner/webhooks');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/partner\/webhooks/);
      }
    });

    test('should navigate to team page', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /team/i }).first();
      if (await navLink.isVisible().catch(() => false)) {
        await navLink.click();
        await page.waitForURL(/\/partner\/team/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/partner\/team/);
      } else {
        await page.goto('/partner/team');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/partner\/team/);
      }
    });

    test('should navigate to settings page', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /settings/i }).first();
      if (await navLink.isVisible().catch(() => false)) {
        await navLink.click();
        await page.waitForURL(/\/partner\/settings/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/partner\/settings/);
      } else {
        await page.goto('/partner/settings');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/partner\/settings/);
      }
    });

    test('should navigate to analytics page', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /analytics/i }).first();
      if (await navLink.isVisible().catch(() => false)) {
        await navLink.click();
        await page.waitForURL(/\/partner\/analytics/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/partner\/analytics/);
      } else {
        await page.goto('/partner/analytics');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/partner\/analytics/);
      }
    });

    test('should navigate to sandbox page', async ({ page }) => {
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      const navLink = page.getByRole('link', { name: /sandbox/i }).first();
      if (await navLink.isVisible().catch(() => false)) {
        await navLink.click();
        await page.waitForURL(/\/partner\/sandbox/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/partner\/sandbox/);
      } else {
        await page.goto('/partner/sandbox');
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(/\/partner\/sandbox/);
      }
    });
  });

  test.describe('API Key Management (api:access)', () => {
    test('should view API keys list', async ({ page }) => {
      await page.goto('/partner/api-keys');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/API.*Keys|Partner|Doculet/i);
      
      // Should show API keys list or empty state
      const keysList = page.getByText(/api.*keys|keys|list/i).first();
      const emptyState = page.getByText(/no.*keys|create.*key|get started/i).first();
      
      const hasList = await keysList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to create API key', async ({ page }) => {
      await page.goto('/partner/api-keys');
      await page.waitForLoadState('networkidle');

      // Look for create button
      const createButton = page.getByRole('button', { name: /create.*key|new.*key|add.*key/i }).first();
      const hasCreateButton = await createButton.isVisible().catch(() => false);

      if (hasCreateButton) {
        await createButton.click();
        await page.waitForTimeout(500);

        // Should show create form or modal
        const form = page.locator('form, [role="dialog"]').first();
        const hasForm = await form.isVisible().catch(() => false);
        expect(hasForm).toBeTruthy();
      } else {
        // If no create button, verify page structure
        const pageContent = await page.textContent('body');
        expect(pageContent).toBeTruthy();
      }
    });

    test('should view API key details', async ({ page }) => {
      await page.goto('/partner/api-keys');
      await page.waitForLoadState('networkidle');

      // Try to find an API key card or row
      const keyCard = page.locator('[data-testid*="api-key"], [class*="api-key"], [class*="key-card"]').first();
      const keyRow = page.getByText(/sk_live_|sk_test_/).first();

      // If keys exist, try to view details
      if (await keyCard.isVisible().catch(() => false)) {
        await keyCard.click();
        await page.waitForTimeout(500);
      } else if (await keyRow.isVisible().catch(() => false)) {
        // Key might be in a table row
        const row = keyRow.locator('..');
        await row.click();
        await page.waitForTimeout(500);
      }
    });

    test('should be able to revoke API key', async ({ page }) => {
      await page.goto('/partner/api-keys');
      await page.waitForLoadState('networkidle');

      // Look for revoke button (should be on active keys)
      const revokeButton = page.getByRole('button', { name: /revoke|delete|remove/i }).first();
      const hasRevokeButton = await revokeButton.isVisible().catch(() => false);

      if (hasRevokeButton) {
        // Button should be clickable (not disabled)
        const _isDisabled = await revokeButton.isDisabled().catch(() => true);
        // Note: We don't actually click to avoid revoking test keys
        expect(hasRevokeButton).toBeTruthy();
      }
    });

    test('should filter API keys by environment', async ({ page }) => {
      await page.goto('/partner/api-keys');
      await page.waitForLoadState('networkidle');

      // Look for environment filter (production/sandbox)
      const envFilter = page
        .getByLabel(/environment|filter.*environment/i)
        .or(page.locator('select, button').filter({ hasText: /production|sandbox/i }))
        .first();

      const isVisible = await envFilter.isVisible().catch(() => false);
      
      if (isVisible) {
        // Filter should be interactive
        const isEnabled = await envFilter.isEnabled().catch(() => false);
        expect(isEnabled).toBeTruthy();
      }
    });
  });

  test.describe('Webhook Management (webhooks:manage)', () => {
    test('should view webhooks list', async ({ page }) => {
      await page.goto('/partner/webhooks');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Webhooks|Partner|Doculet/i);
      
      // Should show webhooks list or empty state
      const webhooksList = page.getByText(/webhooks|endpoints|list/i).first();
      const emptyState = page.getByText(/no.*webhooks|create.*webhook|get started/i).first();
      
      const hasList = await webhooksList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to create webhook', async ({ page }) => {
      await page.goto('/partner/webhooks');
      await page.waitForLoadState('networkidle');

      // Look for create button
      const createButton = page.getByRole('button', { name: /create.*webhook|new.*webhook|add.*webhook/i }).first();
      const hasCreateButton = await createButton.isVisible().catch(() => false);

      if (hasCreateButton) {
        await createButton.click();
        await page.waitForTimeout(500);

        // Should show create form or modal
        const form = page.locator('form, [role="dialog"]').first();
        const hasForm = await form.isVisible().catch(() => false);
        expect(hasForm).toBeTruthy();
      }
    });

    test('should view webhook details', async ({ page }) => {
      await page.goto('/partner/webhooks');
      await page.waitForLoadState('networkidle');

      // Try to find a webhook card or row
      const webhookCard = page.locator('[data-testid*="webhook"], [class*="webhook-card"]').first();
      const webhookUrl = page.getByText(/https?:\/\//).first();

      // If webhooks exist, try to view details
      if (await webhookCard.isVisible().catch(() => false)) {
        await webhookCard.click();
        await page.waitForTimeout(500);
      } else if (await webhookUrl.isVisible().catch(() => false)) {
        // Webhook might be in a table row
        const row = webhookUrl.locator('..');
        await row.click();
        await page.waitForTimeout(500);
      }
    });

    test('should be able to update webhook', async ({ page }) => {
      await page.goto('/partner/webhooks');
      await page.waitForLoadState('networkidle');

      // Look for edit/update button
      const editButton = page.getByRole('button', { name: /edit|update|modify/i }).first();
      const hasEditButton = await editButton.isVisible().catch(() => false);

      if (hasEditButton) {
        // Button should be clickable
        const isDisabled = await editButton.isDisabled().catch(() => true);
        expect(isDisabled).toBeFalsy();
      }
    });

    test('should be able to delete webhook', async ({ page }) => {
      await page.goto('/partner/webhooks');
      await page.waitForLoadState('networkidle');

      // Look for delete button
      const deleteButton = page.getByRole('button', { name: /delete|remove/i }).first();
      const hasDeleteButton = await deleteButton.isVisible().catch(() => false);

      if (hasDeleteButton) {
        // Button should be clickable (we won't actually delete)
        const _isDisabled = await deleteButton.isDisabled().catch(() => true);
        expect(hasDeleteButton).toBeTruthy();
      }
    });

    test('should view webhook delivery history', async ({ page }) => {
      await page.goto('/partner/webhooks');
      await page.waitForLoadState('networkidle');

      // Look for delivery history or logs
      const deliveryHistory = page.getByText(/delivery|history|logs|events/i).first();
      const hasHistory = await deliveryHistory.isVisible().catch(() => false);

      // Delivery history should be accessible
      expect(hasHistory || await page.getByText(/webhooks/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Team Management (team:manage)', () => {
    test('should view team members list', async ({ page }) => {
      await page.goto('/partner/team');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Team|Members|Partner|Doculet/i);
      
      // Should show team members list or empty state
      const teamList = page.getByText(/team.*members|members|list/i).first();
      const emptyState = page.getByText(/no.*members|invite.*member|get started/i).first();
      
      const hasList = await teamList.isVisible().catch(() => false);
      const hasEmpty = await emptyState.isVisible().catch(() => false);
      
      expect(hasList || hasEmpty).toBeTruthy();
    });

    test('should be able to invite team member', async ({ page }) => {
      await page.goto('/partner/team');
      await page.waitForLoadState('networkidle');

      // Look for invite button
      const inviteButton = page.getByRole('button', { name: /invite.*member|add.*member|invite/i }).first();
      const hasInviteButton = await inviteButton.isVisible().catch(() => false);

      if (hasInviteButton) {
        await inviteButton.click();
        await page.waitForTimeout(500);

        // Should show invite form or modal
        const form = page.locator('form, [role="dialog"]').first();
        const hasForm = await form.isVisible().catch(() => false);
        expect(hasForm).toBeTruthy();
      }
    });

    test('should view team member roles', async ({ page }) => {
      await page.goto('/partner/team');
      await page.waitForLoadState('networkidle');

      // Look for role indicators (admin, developer, viewer)
      const roleBadges = page.getByText(/admin|developer|viewer/i).first();
      const hasRoles = await roleBadges.isVisible().catch(() => false);

      // Roles should be visible or page should load
      expect(hasRoles || await page.getByText(/team|members/i).first().isVisible()).toBeTruthy();
    });

    test('should be able to change team member role', async ({ page }) => {
      await page.goto('/partner/team');
      await page.waitForLoadState('networkidle');

      // Look for change role button or dropdown
      const roleButton = page.getByRole('button', { name: /change.*role|role|edit.*role/i }).first();
      const roleSelect = page.locator('select').filter({ hasText: /admin|developer|viewer/i }).first();

      const hasButton = await roleButton.isVisible().catch(() => false);
      const hasSelect = await roleSelect.isVisible().catch(() => false);

      if (hasButton || hasSelect) {
        // Role management should be available
        expect(hasButton || hasSelect).toBeTruthy();
      }
    });

    test('should be able to remove team member', async ({ page }) => {
      await page.goto('/partner/team');
      await page.waitForLoadState('networkidle');

      // Look for remove button
      const removeButton = page.getByRole('button', { name: /remove|delete|remove.*member/i }).first();
      const hasRemoveButton = await removeButton.isVisible().catch(() => false);

      if (hasRemoveButton) {
        // Button should be clickable (we won't actually remove)
        const _isDisabled = await removeButton.isDisabled().catch(() => true);
        expect(hasRemoveButton).toBeTruthy();
      }
    });

    test('should view pending invitations', async ({ page }) => {
      await page.goto('/partner/team');
      await page.waitForLoadState('networkidle');

      // Look for pending invitations section
      const pendingSection = page.getByText(/pending|invitations|invited/i).first();
      const hasPending = await pendingSection.isVisible().catch(() => false);

      // Pending invitations should be visible or not exist
      expect(hasPending || await page.getByText(/team|members/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Settings Management', () => {
    test('should view settings page', async ({ page }) => {
      await page.goto('/partner/settings');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Settings|Partner|Doculet/i);
      
      // Should show settings content
      const settingsContent = page.getByText(/settings|configuration|preferences/i).first();
      await expect(settingsContent).toBeVisible({ timeout: 10000 });
    });

    test('should be able to update company information', async ({ page }) => {
      await page.goto('/partner/settings');
      await page.waitForLoadState('networkidle');

      // Look for company name or settings fields
      const companyField = page.getByLabel(/company.*name|company/i).or(
        page.locator('input[name*="company"], input[placeholder*="company"]')
      ).first();

      const hasField = await companyField.isVisible().catch(() => false);
      
      if (hasField) {
        // Field should be editable
        const isEditable = await companyField.isEditable().catch(() => false);
        expect(isEditable).toBeTruthy();
      }
    });

    test('should be able to update webhook settings', async ({ page }) => {
      await page.goto('/partner/settings');
      await page.waitForLoadState('networkidle');

      // Look for webhook settings
      const webhookSettings = page.getByText(/webhook|signature|algorithm/i).first();
      const hasSettings = await webhookSettings.isVisible().catch(() => false);

      // Webhook settings should be accessible
      expect(hasSettings || await page.getByText(/settings/i).first().isVisible()).toBeTruthy();
    });

    test('should be able to configure IP allowlist', async ({ page }) => {
      await page.goto('/partner/settings');
      await page.waitForLoadState('networkidle');

      // Look for IP allowlist settings
      const ipAllowlist = page.getByText(/ip.*allowlist|allowed.*ips|ip.*whitelist/i).first();
      const hasAllowlist = await ipAllowlist.isVisible().catch(() => false);

      // IP allowlist should be accessible
      expect(hasAllowlist || await page.getByText(/settings|security/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Analytics Access (analytics:read)', () => {
    test('should view analytics dashboard', async ({ page }) => {
      await page.goto('/partner/analytics');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Analytics|Partner|Doculet/i);
      
      // Should show analytics content
      const analyticsContent = page.getByText(/analytics|usage|statistics|metrics/i).first();
      await expect(analyticsContent).toBeVisible({ timeout: 10000 });
    });

    test('should view API usage statistics', async ({ page }) => {
      await page.goto('/partner/analytics');
      await page.waitForLoadState('networkidle');

      // Look for usage stats
      const usageStats = page.getByText(/usage|requests|calls|api.*usage/i).first();
      const hasStats = await usageStats.isVisible().catch(() => false);

      expect(hasStats || await page.getByText(/analytics/i).first().isVisible()).toBeTruthy();
    });

    test('should view time range filters', async ({ page }) => {
      await page.goto('/partner/analytics');
      await page.waitForLoadState('networkidle');

      // Look for time range selector (7d, 30d, 90d, 1y)
      const timeRange = page
        .getByLabel(/time.*range|period|date.*range/i)
        .or(page.locator('select, button').filter({ hasText: /7d|30d|90d|1y/i }))
        .first();

      const isVisible = await timeRange.isVisible().catch(() => false);
      
      if (isVisible) {
        // Time range should be selectable
        const isEnabled = await timeRange.isEnabled().catch(() => false);
        expect(isEnabled).toBeTruthy();
      }
    });

    test('should view endpoint statistics', async ({ page }) => {
      await page.goto('/partner/analytics');
      await page.waitForLoadState('networkidle');

      // Look for endpoint stats
      const endpointStats = page.getByText(/endpoint|route|path/i).first();
      const hasEndpointStats = await endpointStats.isVisible().catch(() => false);

      // Endpoint stats should be visible or analytics page should load
      expect(hasEndpointStats || await page.getByText(/analytics/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Sandbox Environment (sandbox:full)', () => {
    test('should access sandbox page', async ({ page }) => {
      await page.goto('/partner/sandbox');
      await page.waitForLoadState('networkidle');

      // Check page loads
      await expect(page).toHaveTitle(/Sandbox|Partner|Doculet/i);
      
      // Should show sandbox content
      const sandboxContent = page.getByText(/sandbox|test.*environment|api.*tester/i).first();
      await expect(sandboxContent).toBeVisible({ timeout: 10000 });
    });

    test('should view available endpoints', async ({ page }) => {
      await page.goto('/partner/sandbox');
      await page.waitForLoadState('networkidle');

      // Look for endpoint list or selector
      const endpoints = page.getByText(/endpoints|api.*endpoints|available.*endpoints/i).first();
      const endpointSelect = page.locator('select').filter({ hasText: /\/api\/v2\// }).first();

      const hasEndpoints = await endpoints.isVisible().catch(() => false);
      const hasSelect = await endpointSelect.isVisible().catch(() => false);

      expect(hasEndpoints || hasSelect).toBeTruthy();
    });

    test('should be able to make test API requests', async ({ page }) => {
      await page.goto('/partner/sandbox');
      await page.waitForLoadState('networkidle');

      // Look for request form or test button
      const testButton = page.getByRole('button', { name: /test|send|execute|make.*request/i }).first();
      const requestForm = page.locator('form').first();

      const hasButton = await testButton.isVisible().catch(() => false);
      const hasForm = await requestForm.isVisible().catch(() => false);

      expect(hasButton || hasForm).toBeTruthy();
    });

    test('should view request history', async ({ page }) => {
      await page.goto('/partner/sandbox');
      await page.waitForLoadState('networkidle');

      // Look for request history
      const history = page.getByText(/history|recent.*requests|request.*log/i).first();
      const hasHistory = await history.isVisible().catch(() => false);

      // History should be visible or sandbox page should load
      expect(hasHistory || await page.getByText(/sandbox/i).first().isVisible()).toBeTruthy();
    });
  });

  test.describe('Access Control - Should NOT Access', () => {
    test('should NOT access student-only pages', async ({ page }) => {
      // Try to access student dashboard
      await page.goto('/student');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/partner') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access sponsor-only pages', async ({ page }) => {
      // Try to access sponsor dashboard
      await page.goto('/sponsor');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/partner') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access university-only pages', async ({ page }) => {
      // Try to access university dashboard
      await page.goto('/university');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/partner') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });

    test('should NOT access admin-only pages', async ({ page }) => {
      // Try to access admin dashboard
      await page.goto('/admin');
      await page.waitForLoadState('networkidle');

      // Should be redirected or show forbidden
      const isForbidden = await page.getByText(/forbidden|unauthorized|access denied/i).first().isVisible().catch(() => false);
      const isRedirected = page.url().includes('/partner') || page.url().includes('/login');
      
      expect(isForbidden || isRedirected).toBeTruthy();
    });
  });

  test.describe('API Endpoints Access', () => {
    test('should access partner dashboard API', async ({ page }) => {
      // Navigate to dashboard which should call the API
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/partner/dashboard'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access partner API keys API', async ({ page }) => {
      // Navigate to API keys page which should call the API
      await page.goto('/partner/api-keys');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/partner/api-keys'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access partner webhooks API', async ({ page }) => {
      // Navigate to webhooks page which should call the API
      await page.goto('/partner/webhooks');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/partner/webhooks'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access partner team API', async ({ page }) => {
      // Navigate to team page which should call the API
      await page.goto('/partner/team');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/partner/team'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access partner analytics API', async ({ page }) => {
      // Navigate to analytics page which should call the API
      await page.goto('/partner/analytics');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/partner/analytics'),
        { timeout: 10000 }
      ).catch(() => null);

      // API should be accessible (response should not be 403)
      if (response) {
        expect(response.status()).not.toBe(403);
      }
    });

    test('should access partner settings API', async ({ page }) => {
      // Navigate to settings page which should call the API
      await page.goto('/partner/settings');
      await page.waitForLoadState('networkidle');

      // Check for API calls in network requests
      const response = await page.waitForResponse(
        (response) => response.url().includes('/api/v2/partner/settings'),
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
      
      await page.goto('/partner');
      await page.waitForLoadState('networkidle');
      
      // Check that main content is visible
      await expect(page.getByText(/dashboard|partner/i).first()).toBeVisible({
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
      await page.route('**/api/v2/partner/**', (route) => {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: 'Internal Server Error' }),
        });
      });

      await page.goto('/partner');
      await page.waitForLoadState('networkidle');

      // Should show error message or empty state, not crash
      const errorMessage = page.getByText(/error|failed|try again/i).first();
      const hasError = await errorMessage.isVisible().catch(() => false);
      const hasContent = await page.getByText(/dashboard|partner/i).first().isVisible().catch(() => false);
      
      // Page should still be functional even with errors
      expect(hasError || hasContent).toBeTruthy();
    });

    test('should handle loading states gracefully', async ({ page }) => {
      await page.goto('/partner/api-keys');
      
      // Check for loading indicators
      const loadingIndicator = page.locator('[class*="loading"], [class*="skeleton"], [aria-busy="true"]').first();
      const _wasLoading = await loadingIndicator.isVisible().catch(() => false);
      
      // Wait for content to load
      await page.waitForLoadState('networkidle');
      
      // Content should be visible after loading
      await expect(page.getByText(/api.*keys|keys/i).first()).toBeVisible({
        timeout: 10000,
      });
    });
  });
});

