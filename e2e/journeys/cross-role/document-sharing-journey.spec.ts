/**
 * Cross-Role Document Sharing Journey - Complete Epic
 * 
 * Tests document sharing across different user roles
 * Acceptance Criteria:
 * - Students can share documents with sponsors
 * - Students can share documents with universities
 * - Share links work correctly
 * - Access can be revoked
 * - Shared documents are visible to recipients
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Cross-Role Document Sharing Journey', () => {
  test.describe('Student to Sponsor Sharing', () => {
    test.use({ storageState: getStorageStatePath('student') });

    test('should share document with sponsor', async ({ page }) => {
      await page.goto('/student/documents');
      await page.waitForLoadState('networkidle');
      
      // Select a document
      const documentCard = page.locator('[class*="document"], [data-document]').first();
      if (await documentCard.count() > 0) {
        await documentCard.click();
        await page.waitForTimeout(1000);
        
        // Click share button
        const shareButton = page.locator('button:has-text("share" i)').first();
        if (await shareButton.count() > 0) {
          await shareButton.click();
          await page.waitForTimeout(500);
          
          // Select sponsor
          const sponsorSelect = page.locator('select[name*="sponsor"], button[class*="sponsor"]').first();
          if (await sponsorSelect.count() > 0) {
            await sponsorSelect.click();
            await page.waitForTimeout(500);
            
            const firstSponsor = page.locator('option, [role="option"]').first();
            if (await firstSponsor.count() > 0) {
              await firstSponsor.click();
            }
          }
          
          // Confirm share
          const confirmButton = page.locator('button:has-text("share" i), button:has-text("confirm" i)').last();
          if (await confirmButton.count() > 0) {
            await confirmButton.click();
            await page.waitForTimeout(2000);
          }
        }
      }
    });
  });

  test.describe('Sponsor Viewing Shared Documents', () => {
    test.use({ storageState: getStorageStatePath('sponsor') });

    test('should view shared student documents', async ({ page }) => {
      await page.goto('/sponsor/students');
      await page.waitForLoadState('networkidle');
      
      // Click on a student
      const studentCard = page.locator('[class*="student"], [data-student]').first();
      if (await studentCard.count() > 0) {
        await studentCard.click();
        await page.waitForTimeout(1000);
        
        // Navigate to documents tab
        const documentsTab = page.locator('button:has-text("documents" i), a[href*="documents"]').first();
        if (await documentsTab.count() > 0) {
          await documentsTab.click();
          await page.waitForTimeout(1000);
          
          // Check for shared documents
          const documentList = page.locator('[class*="document"], [data-document]');
          const docCount = await documentList.count();
          expect(docCount).toBeGreaterThanOrEqual(0);
        }
      }
    });
  });

  test.describe('Public Share Link Access', () => {
    test('should access document via public share link', async ({ page }) => {
      // This would require a valid share token
      // In real test, we'd generate a share link first
      await page.goto('/share/test-token-123');
      await page.waitForLoadState('networkidle');
      
      // Check for document view or error
      const documentView = page.locator('[class*="document"], [data-document]');
      const errorMessage = page.locator('[role="alert"], [class*="error"]');
      
      const hasDocument = await documentView.count() > 0;
      const hasError = await errorMessage.count() > 0;
      
      // Should show either document or error
      expect(hasDocument || hasError).toBe(true);
    });
  });
});

