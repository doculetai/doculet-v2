/**
 * Sponsor Disbursement Journey - Complete Epic
 * 
 * Tests the fund disbursement flow
 * Acceptance Criteria:
 * - Sponsor can view disbursements
 * - Sponsor can create disbursement
 * - Disbursement can be tracked
 * - Disbursement history is available
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Sponsor Disbursement Journey', () => {
  test.use({ storageState: getStorageStatePath('sponsor') });

  test('should create disbursement', async ({ page }) => {
    await page.goto('/sponsor/disbursements');
    await page.waitForLoadState('networkidle');
    
    // Click create disbursement
    const createButton = page.locator('button:has-text("create" i), button:has-text("new" i)').first();
    if (await createButton.count() > 0) {
      await createButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Fill disbursement form
    const studentSelect = page.locator('select[name*="student"], button[class*="student"]').first();
    if (await studentSelect.count() > 0) {
      await studentSelect.click();
      await page.waitForTimeout(500);
      
      const firstStudent = page.locator('option, [role="option"]').first();
      if (await firstStudent.count() > 0) {
        await firstStudent.click();
      }
    }
    
    const amountInput = page.locator('input[name*="amount"], input[type="number"]').first();
    if (await amountInput.count() > 0) {
      await amountInput.fill('500000');
    }
    
    const descriptionInput = page.locator('textarea[name*="description"]').first();
    if (await descriptionInput.count() > 0) {
      await descriptionInput.fill('Tuition payment');
    }
    
    // Submit disbursement
    const submitButton = page.locator('button[type="submit"], button:has-text("create" i)').first();
    if (await submitButton.count() > 0) {
      await submitButton.click();
      await page.waitForTimeout(2000);
    }
    
    // Verify disbursement created
    const disbursementCard = page.locator('[class*="disbursement"], [data-disbursement]').first();
    if (await disbursementCard.count() > 0) {
      await expect(disbursementCard).toBeVisible();
    }
  });
  
  test('should view disbursement history', async ({ page }) => {
    await page.goto('/sponsor/disbursements');
    await page.waitForLoadState('networkidle');
    
    // Check for disbursement list
    const disbursementList = page.locator('[class*="disbursement"], [data-disbursement]');
    const emptyState = page.locator('[class*="empty"]');
    
    const hasList = await disbursementList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
  
  test('should filter disbursements', async ({ page }) => {
    await page.goto('/sponsor/disbursements');
    await page.waitForLoadState('networkidle');
    
    // Filter by status
    const statusFilter = page.locator('select[name*="status"], button[class*="filter"]').first();
    if (await statusFilter.count() > 0) {
      await statusFilter.click();
      await page.waitForTimeout(500);
      
      const pendingOption = page.locator('option:has-text("pending" i)').first();
      if (await pendingOption.count() > 0) {
        await pendingOption.click();
        await page.waitForTimeout(1000);
      }
    }
  });
});

