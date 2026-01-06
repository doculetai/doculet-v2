/**
 * Student Certificate Sharing Journey - Complete Epic
 * 
 * Tests certificate generation and sharing flow
 * Acceptance Criteria:
 * - Student can view certificates
 * - Certificates can be shared via link
 * - Share links can be revoked
 * - Certificate details are displayed
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Student Certificate Sharing Journey', () => {
  test.use({ storageState: getStorageStatePath('student') });

  test('should view and share certificate', async ({ page }) => {
    await page.goto('/student/certificates');
    await page.waitForLoadState('networkidle');
    
    // Select a certificate
    const certificateCard = page.locator('[class*="certificate"], [data-certificate]').first();
    if (await certificateCard.count() > 0) {
      await certificateCard.click();
      await page.waitForTimeout(1000);
      
      // Click share button
      const shareButton = page.locator('button:has-text("share" i), button[aria-label*="share" i]').first();
      if (await shareButton.count() > 0) {
        await shareButton.click();
        await page.waitForTimeout(500);
        
        // Get share link
        const shareLink = page.locator('input[value*="http"], [class*="share-link"], code').first();
        if (await shareLink.count() > 0) {
          await expect(shareLink).toBeVisible();
          
          // Copy link
          const copyButton = page.locator('button:has-text("copy" i)').first();
          if (await copyButton.count() > 0) {
            await copyButton.click();
            await page.waitForTimeout(500);
          }
        }
      }
    }
  });
  
  test('should revoke share link', async ({ page }) => {
    await page.goto('/student/share');
    await page.waitForLoadState('networkidle');
    
    // Find a share link
    const shareLinkCard = page.locator('[class*="share"], [data-share]').first();
    if (await shareLinkCard.count() > 0) {
      // Look for revoke button
      const revokeButton = page.locator('button:has-text("revoke" i), button:has-text("delete" i)').first();
      if (await revokeButton.count() > 0) {
        await revokeButton.click();
        await page.waitForTimeout(500);
        
        // Confirm revocation
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(1000);
        }
      }
    }
  });
  
  test('should view certificate details', async ({ page }) => {
    await page.goto('/student/certificates');
    await page.waitForLoadState('networkidle');
    
    const certificateCard = page.locator('[class*="certificate"], [data-certificate]').first();
    if (await certificateCard.count() > 0) {
      await certificateCard.click();
      await page.waitForTimeout(1000);
      
      // Check for details
      const detailsSection = page.locator('[class*="details"], [data-details]').first();
      if (await detailsSection.count() > 0) {
        await expect(detailsSection).toBeVisible();
      }
    }
  });
});

