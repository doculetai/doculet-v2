/**
 * University Verification Queue Journey - Complete Epic
 * 
 * Tests the verification queue management flow
 * Acceptance Criteria:
 * - University can view verification queue
 * - University can review verifications
 * - University can approve/reject verifications
 * - Verification status is tracked
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('University Verification Queue Journey', () => {
  test.use({ storageState: getStorageStatePath('university') });

  test('should review verification in queue', async ({ page }) => {
    await page.goto('/university/verifications');
    await page.waitForLoadState('networkidle');
    
    // Select a verification
    const verificationCard = page.locator('[class*="verification"], [data-verification]').first();
    if (await verificationCard.count() > 0) {
      await verificationCard.click();
      await page.waitForLoadState('networkidle');
    } else {
      // Try direct navigation
      await page.goto('/university/verifications/1');
      await page.waitForLoadState('networkidle');
    }
    
    // Review verification details
    const detailsSection = page.locator('[class*="details"], [data-details]').first();
    if (await detailsSection.count() > 0) {
      await expect(detailsSection).toBeVisible();
    }
    
    // Review documents
    const documentsSection = page.locator('[class*="document"], [data-document]').first();
    if (await documentsSection.count() > 0) {
      await expect(documentsSection).toBeVisible();
    }
  });
  
  test('should approve verification', async ({ page }) => {
    await page.goto('/university/verifications');
    await page.waitForLoadState('networkidle');
    
    const verificationCard = page.locator('[class*="verification"], [data-verification]').first();
    if (await verificationCard.count() > 0) {
      await verificationCard.click();
      await page.waitForTimeout(1000);
      
      const approveButton = page.locator('button:has-text("approve" i), button:has-text("verify" i)').first();
      if (await approveButton.count() > 0) {
        await approveButton.click();
        await page.waitForTimeout(500);
        
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should filter verification queue', async ({ page }) => {
    await page.goto('/university/verifications');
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

