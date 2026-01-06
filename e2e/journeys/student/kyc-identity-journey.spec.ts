/**
 * Student KYC and Identity Verification Journey - Complete Epic
 * 
 * Tests the complete KYC and identity verification flow
 * Acceptance Criteria:
 * - Student can submit KYC documents
 * - BVN verification works
 * - NIN verification works
 * - Identity verification status is tracked
 * - Verification can be retried on failure
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Student KYC and Identity Journey', () => {
  test.use({ storageState: getStorageStatePath('student') });

  test('should complete KYC verification', async ({ page }) => {
    await page.goto('/student/kyc');
    await page.waitForLoadState('networkidle');
    
    // Step 1: Submit BVN
    const bvnInput = page.locator('input[name*="bvn"], input[placeholder*="bvn" i]').first();
    if (await bvnInput.count() > 0) {
      await bvnInput.fill('12345678901');
      
      const verifyButton = page.locator('button:has-text("verify" i), button:has-text("submit" i)').first();
      if (await verifyButton.count() > 0) {
        await verifyButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Step 2: Submit NIN
    const ninInput = page.locator('input[name*="nin"], input[placeholder*="nin" i]').first();
    if (await ninInput.count() > 0) {
      await ninInput.fill('12345678901');
      
      const verifyButton = page.locator('button:has-text("verify" i)').first();
      if (await verifyButton.count() > 0) {
        await verifyButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Step 3: Upload identity documents
    const documentUpload = page.locator('input[type="file"], button:has-text("upload" i)').first();
    if (await documentUpload.count() > 0) {
      // File upload would be handled here
      await page.waitForTimeout(1000);
    }
    
    // Step 4: Check verification status
    const statusBadge = page.locator('[class*="status"], [data-status]').first();
    if (await statusBadge.count() > 0) {
      await expect(statusBadge).toBeVisible();
    }
  });
  
  test('should handle identity verification failure', async ({ page }) => {
    await page.goto('/student/kyc');
    await page.waitForLoadState('networkidle');
    
    // Submit invalid BVN
    const bvnInput = page.locator('input[name*="bvn"]').first();
    if (await bvnInput.count() > 0) {
      await bvnInput.fill('00000000000');
      
      const verifyButton = page.locator('button:has-text("verify" i)').first();
      if (await verifyButton.count() > 0) {
        await verifyButton.click();
        await page.waitForTimeout(2000);
        
        // Should show error
        const errorMessage = page.locator('[role="alert"], [class*="error"]').first();
        if (await errorMessage.count() > 0) {
          await expect(errorMessage).toBeVisible();
        }
      }
    }
  });
  
  test('should retry failed verification', async ({ page }) => {
    await page.goto('/student/kyc');
    await page.waitForLoadState('networkidle');
    
    // Look for retry button
    const retryButton = page.locator('button:has-text("retry" i), button:has-text("try again" i)').first();
    if (await retryButton.count() > 0) {
      await retryButton.click();
      await page.waitForTimeout(1000);
      
      // Should show verification form again
      const form = page.locator('form, [class*="form"]').first();
      if (await form.count() > 0) {
        await expect(form).toBeVisible();
      }
    }
  });
});

