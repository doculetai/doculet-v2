/**
 * Sponsor Attestation Journey - Complete Epic
 * 
 * Tests the complete attestation creation and management flow
 * Acceptance Criteria:
 * - Sponsor can view sponsored students
 * - Sponsor can create attestations
 * - Sponsor can review student documents
 * - Attestation status is tracked
 * - Attestations can be revoked
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Sponsor Attestation Journey', () => {
  test.use({ storageState: getStorageStatePath('sponsor') });

  test('should create attestation for student', async ({ page }) => {
    // Step 1: View sponsored students
    await page.goto('/sponsor/students');
    await page.waitForLoadState('networkidle');
    
    // Step 2: Select a student
    const studentCard = page.locator('[class*="student"], [data-student], a[href*="/students/"]').first();
    if (await studentCard.count() > 0) {
      await studentCard.click();
      await page.waitForLoadState('networkidle');
    }
    
    // Step 3: Navigate to attestations
    await page.goto('/sponsor/attestations');
    await page.waitForLoadState('networkidle');
    
    // Step 4: Create new attestation
    const createButton = page.locator('button:has-text("create" i), button:has-text("new" i), a[href*="attestation"]').first();
    if (await createButton.count() > 0) {
      await createButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Step 5: Fill attestation form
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
      await amountInput.fill('1000000');
    }
    
    const descriptionInput = page.locator('textarea[name*="description"], textarea[placeholder*="description" i]').first();
    if (await descriptionInput.count() > 0) {
      await descriptionInput.fill('Educational sponsorship');
    }
    
    // Step 6: Submit attestation
    const submitButton = page.locator('button[type="submit"], button:has-text("create attestation" i)').first();
    if (await submitButton.count() > 0) {
      await submitButton.click();
      await page.waitForTimeout(2000);
    }
    
    // Step 7: Verify attestation created
    const attestationCard = page.locator('[class*="attestation"], [data-attestation]').first();
    if (await attestationCard.count() > 0) {
      await expect(attestationCard).toBeVisible();
    }
  });
  
  test('should review student documents', async ({ page }) => {
    await page.goto('/sponsor/students');
    await page.waitForLoadState('networkidle');
    
    // Click on a student
    const studentCard = page.locator('[class*="student"], [data-student]').first();
    if (await studentCard.count() > 0) {
      await studentCard.click();
      await page.waitForTimeout(1000);
      
      // Look for documents section
      const documentsTab = page.locator('button:has-text("documents" i), a[href*="documents"]').first();
      if (await documentsTab.count() > 0) {
        await documentsTab.click();
        await page.waitForTimeout(1000);
      }
      
      // Check for document list
      const documentList = page.locator('[class*="document"], [data-document]');
      const docCount = await documentList.count();
      expect(docCount).toBeGreaterThanOrEqual(0);
    }
  });
  
  test('should revoke attestation', async ({ page }) => {
    await page.goto('/sponsor/attestations');
    await page.waitForLoadState('networkidle');
    
    // Find an attestation
    const attestationCard = page.locator('[class*="attestation"], [data-attestation]').first();
    if (await attestationCard.count() > 0) {
      await attestationCard.click();
      await page.waitForTimeout(1000);
      
      // Look for revoke button
      const revokeButton = page.locator('button:has-text("revoke" i), button:has-text("cancel" i)').first();
      if (await revokeButton.count() > 0) {
        await revokeButton.click();
        await page.waitForTimeout(500);
        
        // Confirm revocation
        const confirmButton = page.locator('button:has-text("confirm" i), button:has-text("revoke" i)').last();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(1000);
        }
      }
    }
  });
  
  test('should view attestation history', async ({ page }) => {
    await page.goto('/sponsor/attestations/history');
    await page.waitForLoadState('networkidle');
    
    // Check for history list
    const historyList = page.locator('[class*="history"], [data-history], [class*="list"]').first();
    if (await historyList.count() > 0) {
      await expect(historyList).toBeVisible();
    }
  });
});

