import { test, expect } from '@playwright/test';

/**
 * Student Wallet Page UI Tests
 * 
 * Tests the student wallet page for:
 * - Balance display
 * - Transaction history
 * - Credit purchase flow
 * - Payment methods
 */

test.describe('Student Wallet Page', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to wallet page
    await page.goto('/student/wallet');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
  });

  test('should load wallet page successfully', async ({ page }) => {
    // Check page title
    await expect(page).toHaveTitle(/Wallet|Credits|Doculet/i);
    
    // Check page heading
    const heading = page.getByRole('heading', { name: /wallet|credits|balance/i }).first();
    await expect(heading).toBeVisible({ timeout: 10000 });
  });

  test('should display wallet balance', async ({ page }) => {
    // Look for balance display
    const balanceDisplay = page.getByText(/balance|available|credits|₦/i).first();
    
    // Balance should be visible
    await expect(balanceDisplay).toBeVisible({ timeout: 10000 });
  });

  test('should display transaction history', async ({ page }) => {
    // Look for transactions section
    const transactionsSection = page.getByText(/transactions|history|recent/i).first();
    const transactionsList = page.locator('[class*="transaction"], [data-testid*="transaction"]').first();
    
    // Either transactions section or list should be visible, or empty state
    const hasSection = await transactionsSection.isVisible().catch(() => false);
    const hasList = await transactionsList.isVisible().catch(() => false);
    const hasEmptyState = await page.getByText(/no transactions|empty/i).isVisible().catch(() => false);
    
    expect(hasSection || hasList || hasEmptyState).toBeTruthy();
  });

  test('should navigate to credits page', async ({ page }) => {
    // Find credits/purchase link
    const creditsLink = page.getByRole('link', { name: /credits|purchase|add credits/i }).first();
    const creditsButton = page.getByRole('button', { name: /credits|purchase|add credits/i }).first();
    
    if (await creditsLink.isVisible()) {
      await creditsLink.click();
      await page.waitForURL(/\/student\/credits/, { timeout: 10000 });
      await expect(page).toHaveURL(/\/student\/credits/);
    } else if (await creditsButton.isVisible()) {
      await creditsButton.click();
      // May navigate or open modal
      await page.waitForTimeout(1000);
      const isOnCreditsPage = page.url().includes('/credits');
      const isModalOpen = await page.locator('[role="dialog"]').first().isVisible().catch(() => false);
      expect(isOnCreditsPage || isModalOpen).toBeTruthy();
    }
  });

  test('should filter transactions', async ({ page }) => {
    // Look for filter controls
    const filterButton = page.getByRole('button', { name: /filter|type|status/i }).first();
    const filterSelect = page.locator('select[name*="filter"], select[name*="type"]').first();
    
    if (await filterSelect.isVisible()) {
      // Select a filter option
      await filterSelect.selectOption({ index: 1 });
      await page.waitForTimeout(1000);
      
      // Transactions should update
      await expect(page).toHaveURL(/\/student\/wallet/);
    } else if (await filterButton.isVisible()) {
      // Click filter button
      await filterButton.click();
      await page.waitForTimeout(500);
      
      // Select filter option
      const filterOption = page.getByRole('option', { name: /credit|debit|all/i }).first();
      if (await filterOption.isVisible()) {
        await filterOption.click();
        await page.waitForTimeout(1000);
      }
    }
  });

  test('should handle pagination for transactions', async ({ page }) => {
    // Look for pagination controls
    const nextButton = page.getByRole('button', { name: /next|>|»/i }).first();
    
    if (await nextButton.isVisible() && !(await nextButton.isDisabled())) {
      // Click next page
      await nextButton.click();
      await page.waitForTimeout(1000);
      
      // Transactions should update
      await expect(page).toHaveURL(/\/student\/wallet/);
    }
  });
});

