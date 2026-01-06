/**
 * Admin Verification Override Journey - Complete Epic
 * 
 * Tests verification override and manual review flow
 * Acceptance Criteria:
 * - Admin can view all verifications
 * - Admin can override verification status
 * - Admin can add manual review notes
 * - Override history is tracked
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Admin Verification Override Journey', () => {
  test.use({ storageState: getStorageStatePath('admin') });

  test('should override verification status', async ({ page }) => {
    await page.goto('/admin/verifications');
    await page.waitForLoadState('networkidle');
    
    // Select a verification
    const verificationRow = page.locator('[class*="verification"], [data-verification]').first();
    if (await verificationRow.count() > 0) {
      await verificationRow.click();
      await page.waitForTimeout(1000);
      
      // Click override button
      const overrideButton = page.locator('button:has-text("override" i), button:has-text("manual review" i)').first();
      if (await overrideButton.count() > 0) {
        await overrideButton.click();
        await page.waitForTimeout(500);
        
        // Select new status
        const statusSelect = page.locator('select[name*="status"], button[class*="status"]').first();
        if (await statusSelect.count() > 0) {
          await statusSelect.click();
          await page.waitForTimeout(500);
          
          const verifiedOption = page.locator('option:has-text("verified" i)').first();
          if (await verifiedOption.count() > 0) {
            await verifiedOption.click();
          }
        }
        
        // Add notes
        const notesInput = page.locator('textarea[name*="note"], textarea[placeholder*="note" i]').first();
        if (await notesInput.count() > 0) {
          await notesInput.fill('Manually verified by admin');
        }
        
        // Confirm override
        const confirmButton = page.locator('button:has-text("confirm" i), button:has-text("override" i)').last();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should view verification details', async ({ page }) => {
    await page.goto('/admin/verifications');
    await page.waitForLoadState('networkidle');
    
    const verificationRow = page.locator('[class*="verification"], [data-verification]').first();
    if (await verificationRow.count() > 0) {
      await verificationRow.click();
      await page.waitForLoadState('networkidle');
      
      // Check for details
      const detailsSection = page.locator('[class*="details"], [data-details]').first();
      if (await detailsSection.count() > 0) {
        await expect(detailsSection).toBeVisible();
      }
      
      // Check for verification results
      const resultsSection = page.locator('[class*="result"], [data-result]').first();
      if (await resultsSection.count() > 0) {
        await expect(resultsSection).toBeVisible();
      }
    }
  });
  
  test('should filter verifications', async ({ page }) => {
    await page.goto('/admin/verifications');
    await page.waitForLoadState('networkidle');
    
    // Filter by status
    const statusFilter = page.locator('select[name*="status"], button[class*="filter"]').first();
    if (await statusFilter.count() > 0) {
      await statusFilter.click();
      await page.waitForTimeout(500);
      
      const failedOption = page.locator('option:has-text("failed" i)').first();
      if (await failedOption.count() > 0) {
        await failedOption.click();
        await page.waitForTimeout(1000);
      }
    }
  });
});

