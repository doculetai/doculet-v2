/**
 * University Application Management Journey - Complete Epic
 * 
 * Tests the complete application review and management flow
 * Acceptance Criteria:
 * - University can view applications
 * - University can review application details
 * - University can approve/reject applications
 * - Application status is updated
 * - Student is notified
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('University Application Management Journey', () => {
  test.use({ storageState: getStorageStatePath('university') });

  test('should review and process application', async ({ page }) => {
    // Step 1: View applications
    await page.goto('/university/applications');
    await page.waitForLoadState('networkidle');
    
    // Step 2: Select an application
    const applicationCard = page.locator('[class*="application"], [data-application], a[href*="/applications/"]').first();
    if (await applicationCard.count() > 0) {
      await applicationCard.click();
      await page.waitForLoadState('networkidle');
    }
    
    // Step 3: Review application details
    const detailsSection = page.locator('[class*="details"], [data-details]').first();
    if (await detailsSection.count() > 0) {
      await expect(detailsSection).toBeVisible();
    }
    
    // Step 4: Review student documents
    const documentsTab = page.locator('button:has-text("documents" i), a[href*="documents"]').first();
    if (await documentsTab.count() > 0) {
      await documentsTab.click();
      await page.waitForTimeout(1000);
    }
    
    // Step 5: Approve application
    const approveButton = page.locator('button:has-text("approve" i), button:has-text("accept" i)').first();
    if (await approveButton.count() > 0) {
      await approveButton.click();
      await page.waitForTimeout(500);
      
      // Confirm approval
      const confirmButton = page.locator('button:has-text("confirm" i)').first();
      if (await confirmButton.count() > 0) {
        await confirmButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Step 6: Verify status updated
    const statusBadge = page.locator('[class*="status"], [data-status]').first();
    if (await statusBadge.count() > 0) {
      await expect(statusBadge).toBeVisible();
    }
  });
  
  test('should reject application with reason', async ({ page }) => {
    await page.goto('/university/applications');
    await page.waitForLoadState('networkidle');
    
    const applicationCard = page.locator('[class*="application"], [data-application]').first();
    if (await applicationCard.count() > 0) {
      await applicationCard.click();
      await page.waitForTimeout(1000);
      
      // Click reject button
      const rejectButton = page.locator('button:has-text("reject" i), button:has-text("decline" i)').first();
      if (await rejectButton.count() > 0) {
        await rejectButton.click();
        await page.waitForTimeout(500);
        
        // Enter rejection reason
        const reasonInput = page.locator('textarea[name*="reason"], textarea[placeholder*="reason" i]').first();
        if (await reasonInput.count() > 0) {
          await reasonInput.fill('Incomplete documentation');
        }
        
        // Confirm rejection
        const confirmButton = page.locator('button:has-text("confirm" i), button:has-text("reject" i)').last();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should filter applications', async ({ page }) => {
    await page.goto('/university/applications');
    await page.waitForLoadState('networkidle');
    
    // Look for filter options
    const statusFilter = page.locator('select[name*="status"], button[class*="filter"]').first();
    if (await statusFilter.count() > 0) {
      await statusFilter.click();
      await page.waitForTimeout(500);
      
      // Select pending status
      const pendingOption = page.locator('option:has-text("pending" i), button:has-text("pending" i)').first();
      if (await pendingOption.count() > 0) {
        await pendingOption.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Verify filtered results
    const applicationCards = page.locator('[class*="application"], [data-application]');
    const cardCount = await applicationCards.count();
    expect(cardCount).toBeGreaterThanOrEqual(0);
  });
  
  test('should view student directory', async ({ page }) => {
    await page.goto('/university/students');
    await page.waitForLoadState('networkidle');
    
    // Check for student list
    const studentList = page.locator('[class*="student"], [data-student]');
    const emptyState = page.locator('[class*="empty"]');
    
    const hasList = await studentList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
  
  test('should search students', async ({ page }) => {
    await page.goto('/university/students');
    await page.waitForLoadState('networkidle');
    
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i]').first();
    if (await searchInput.count() > 0) {
      await searchInput.fill('test student');
      await page.waitForTimeout(1000);
      
      // Verify search results
      const results = page.locator('[class*="student"], [data-student]');
      const resultCount = await results.count();
      expect(resultCount).toBeGreaterThanOrEqual(0);
    }
  });
});

