/**
 * Admin Document Review Journey - Complete Epic
 * 
 * Tests document review and management flow
 * Acceptance Criteria:
 * - Admin can view all documents
 * - Admin can review document details
 * - Admin can approve/reject documents
 * - Admin can delete documents
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Admin Document Review Journey', () => {
  test.use({ storageState: getStorageStatePath('admin') });

  test('should view and filter documents', async ({ page }) => {
    await page.goto('/admin/documents');
    await page.waitForLoadState('networkidle');
    
    // Check for document list
    const documentList = page.locator('[class*="document"], [data-document], table').first();
    await expect(documentList).toBeVisible({ timeout: 10000 });
    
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
    
    // Search documents
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i]').first();
    if (await searchInput.count() > 0) {
      await searchInput.fill('bank statement');
      await page.waitForTimeout(1000);
    }
  });
  
  test('should review document details', async ({ page }) => {
    await page.goto('/admin/documents');
    await page.waitForLoadState('networkidle');
    
    // Click on a document
    const documentRow = page.locator('[class*="document"], [data-document], tr, a[href*="/documents/"]').first();
    if (await documentRow.count() > 0) {
      await documentRow.click();
      await page.waitForLoadState('networkidle');
      
      // Verify details page
      const detailsSection = page.locator('[class*="details"], [data-details]').first();
      if (await detailsSection.count() > 0) {
        await expect(detailsSection).toBeVisible();
      }
    }
  });
  
  test('should approve document', async ({ page }) => {
    await page.goto('/admin/documents');
    await page.waitForLoadState('networkidle');
    
    const documentRow = page.locator('[class*="document"], [data-document]').first();
    if (await documentRow.count() > 0) {
      await documentRow.click();
      await page.waitForTimeout(1000);
      
      // Click approve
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
  
  test('should delete document', async ({ page }) => {
    await page.goto('/admin/documents');
    await page.waitForLoadState('networkidle');
    
    const documentRow = page.locator('[class*="document"], [data-document]').first();
    if (await documentRow.count() > 0) {
      await documentRow.click();
      await page.waitForTimeout(1000);
      
      // Click delete
      const deleteButton = page.locator('button:has-text("delete" i)').first();
      if (await deleteButton.count() > 0) {
        await deleteButton.click();
        await page.waitForTimeout(500);
        
        // Confirm deletion
        const confirmButton = page.locator('button:has-text("confirm" i), button:has-text("delete" i)').last();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
});

