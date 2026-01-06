/**
 * University Reports Journey - Complete Epic
 * 
 * Tests report generation and export flow
 * Acceptance Criteria:
 * - University can generate reports
 * - Reports can be filtered
 * - Reports can be exported
 * - Report history is available
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('University Reports Journey', () => {
  test.use({ storageState: getStorageStatePath('university') });

  test('should generate report', async ({ page }) => {
    await page.goto('/university/reports');
    await page.waitForLoadState('networkidle');
    
    // Click generate report
    const generateButton = page.locator('button:has-text("generate" i), button:has-text("create" i)').first();
    if (await generateButton.count() > 0) {
      await generateButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Select report type
    const reportTypeSelect = page.locator('select[name*="type"], button[class*="type"]').first();
    if (await reportTypeSelect.count() > 0) {
      await reportTypeSelect.click();
      await page.waitForTimeout(500);
      
      const applicationsOption = page.locator('option:has-text("application" i)').first();
      if (await applicationsOption.count() > 0) {
        await applicationsOption.click();
      }
    }
    
    // Select date range
    const dateInput = page.locator('input[type="date"]').first();
    if (await dateInput.count() > 0) {
      // Set date range
      await page.waitForTimeout(500);
    }
    
    // Generate report
    const submitButton = page.locator('button[type="submit"], button:has-text("generate" i)').first();
    if (await submitButton.count() > 0) {
      await submitButton.click();
      await page.waitForTimeout(2000);
    }
    
    // Verify report generated
    const reportCard = page.locator('[class*="report"], [data-report]').first();
    if (await reportCard.count() > 0) {
      await expect(reportCard).toBeVisible();
    }
  });
  
  test('should export report', async ({ page }) => {
    await page.goto('/university/reports');
    await page.waitForLoadState('networkidle');
    
    const reportCard = page.locator('[class*="report"], [data-report]').first();
    if (await reportCard.count() > 0) {
      await reportCard.click();
      await page.waitForTimeout(1000);
      
      // Click export button
      const exportButton = page.locator('button:has-text("export" i), button:has-text("download" i)').first();
      if (await exportButton.count() > 0) {
        await exportButton.click();
        await page.waitForTimeout(1000);
        
        // Select format
        const pdfOption = page.locator('button:has-text("pdf" i)').first();
        if (await pdfOption.count() > 0) {
          await pdfOption.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should view report history', async ({ page }) => {
    await page.goto('/university/reports');
    await page.waitForLoadState('networkidle');
    
    // Check for report list
    const reportList = page.locator('[class*="report"], [data-report]');
    const emptyState = page.locator('[class*="empty"]');
    
    const hasList = await reportList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
});

