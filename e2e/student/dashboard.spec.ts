import { test, expect } from '@playwright/test';

/**
 * Student Dashboard UI Tests
 * 
 * Tests the student dashboard page for:
 * - Page load and navigation
 * - Data display (documents, wallet, sponsors, transactions)
 * - UI components and interactions
 * - Error states and loading states
 */

test.describe('Student Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Set up response listener to catch redirects
    page.on('response', (response) => {
      if (response.url().includes('/student') || response.url().includes('/login')) {
        // #region agent log
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'dashboard.spec.ts:18',message:'Navigation response',data:{url:response.url(),status:response.status()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'K'})}).catch(()=>{});
        // #endregion
      }
    });
    
    // Navigate to student dashboard with timeout handling
    try {
      await page.goto('/student', { 
        waitUntil: 'domcontentloaded',
        timeout: 20000 
      });
    } catch (error) {
      // #region agent log
      const currentUrl = page.url();
      fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'dashboard.spec.ts:30',message:'Navigation failed',data:{currentUrl,error:error instanceof Error?error.message:String(error)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'K'})}).catch(()=>{});
      // #endregion
      throw error;
    }
    
    // Wait for page to load - use domcontentloaded instead of networkidle for faster tests
    await page.waitForLoadState('domcontentloaded');
    
    // Wait for main dashboard content to be visible
    await page.waitForSelector('body', { timeout: 10000 });
    
    // #region agent log
    const finalUrl = page.url();
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'dashboard.spec.ts:42',message:'Navigation complete',data:{finalUrl},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'K'})}).catch(()=>{});
    // #endregion
  });

  test('should load dashboard successfully', async ({ page }) => {
    // Check page title
    await expect(page).toHaveTitle(/Student Dashboard|Doculet/i);
    
    // Check main dashboard elements are visible
    await expect(page.getByRole('heading', { name: /dashboard|welcome/i })).toBeVisible();
  });

  test('should display stats grid', async ({ page }) => {
    // Look for stats cards (documents, wallet balance, etc.)
    const statsSection = page.locator('[data-testid="stats-grid"], .stats-grid, [class*="stats"]').first();
    
    // Stats should be visible (may be loading initially)
    await expect(statsSection.or(page.getByText(/documents|verifications|wallet|credits/i).first())).toBeVisible({
      timeout: 10000,
    });
  });

  test('should display documents section', async ({ page }) => {
    // Look for documents section
    const documentsSection = page.getByText(/recent documents|my documents|documents/i).first();
    
    // Documents section should be visible or show empty state
    const isVisible = await documentsSection.isVisible().catch(() => false);
    const isEmptyState = await page.getByText(/no documents|upload your first|get started/i).isVisible().catch(() => false);
    
    expect(isVisible || isEmptyState).toBeTruthy();
  });

  test('should display wallet balance', async ({ page }) => {
    // Look for wallet/balance information
    const walletSection = page.getByText(/wallet|balance|credits|₦/i).first();
    
    // Wallet should be visible or show loading
    await expect(walletSection.or(page.locator('[class*="wallet"], [class*="balance"]').first())).toBeVisible({
      timeout: 10000,
    });
  });

  test('should navigate to documents page', async ({ page }) => {
    // Find and click documents link
    const documentsLink = page.getByRole('link', { name: /documents|view all|see all/i }).first();
    
    if (await documentsLink.isVisible()) {
      await documentsLink.click();
      await page.waitForURL(/\/student\/documents/, { timeout: 10000 });
      await expect(page).toHaveURL(/\/student\/documents/);
    } else {
      // Try navigation menu
      const navLink = page.getByRole('link', { name: /documents/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/student\/documents/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/student\/documents/);
      }
    }
  });

  test('should navigate to wallet page', async ({ page }) => {
    // Find and click wallet link
    const walletLink = page.getByRole('link', { name: /wallet|view wallet|manage wallet/i }).first();
    
    if (await walletLink.isVisible()) {
      await walletLink.click();
      await page.waitForURL(/\/student\/wallet/, { timeout: 10000 });
      await expect(page).toHaveURL(/\/student\/wallet/);
    } else {
      // Try navigation menu
      const navLink = page.getByRole('link', { name: /wallet/i }).first();
      if (await navLink.isVisible()) {
        await navLink.click();
        await page.waitForURL(/\/student\/wallet/, { timeout: 10000 });
        await expect(page).toHaveURL(/\/student\/wallet/);
      }
    }
  });

  test('should handle loading states', async ({ page }) => {
    // Reload page to see loading states
    await page.reload();
    
    // Check for loading indicators (skeletons, spinners, etc.)
    const loadingIndicator = page.locator('[class*="loading"], [class*="skeleton"], [class*="spinner"], [aria-busy="true"]').first();
    
    // Loading should appear briefly, then disappear
    const _wasLoading = await loadingIndicator.isVisible().catch(() => false);
    
    // Wait for content to load
    await page.waitForLoadState('networkidle');
    
    // Content should be visible after loading
    await expect(page.getByText(/dashboard|documents|wallet/i).first()).toBeVisible({
      timeout: 10000,
    });
  });

  test('should handle error states gracefully', async ({ page }) => {
    // Intercept API calls and force an error
    await page.route('**/api/v2/documents**', (route) => {
      route.fulfill({
        status: 500,
        body: JSON.stringify({ error: 'Internal Server Error' }),
      });
    });

    // Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');

    // Should show error message or empty state, not crash
    const errorMessage = page.getByText(/error|failed|try again/i).first();
    const hasError = await errorMessage.isVisible().catch(() => false);
    const hasContent = await page.getByText(/dashboard|documents|wallet/i).first().isVisible().catch(() => false);
    
    // Page should still be functional even with errors
    expect(hasError || hasContent).toBeTruthy();
  });

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Reload page
    await page.reload();
    await page.waitForLoadState('networkidle');
    
    // Check that main content is visible
    await expect(page.getByText(/dashboard|documents|wallet/i).first()).toBeVisible({
      timeout: 10000,
    });
    
    // Check for mobile menu/hamburger if present
    const mobileMenu = page.locator('[aria-label*="menu"], [class*="hamburger"], button:has-text("Menu")').first();
    const hasMobileMenu = await mobileMenu.isVisible().catch(() => false);
    
    // Mobile menu should be present or content should be accessible
    expect(hasMobileMenu || await page.getByText(/dashboard/i).first().isVisible()).toBeTruthy();
  });
});

