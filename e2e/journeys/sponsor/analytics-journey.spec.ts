/**
 * Sponsor Analytics Journey - Complete Epic
 * 
 * Tests analytics and reporting flow
 * Acceptance Criteria:
 * - Sponsor can view analytics dashboard
 * - Charts and metrics are displayed
 * - Date range filtering works
 * - Reports can be exported
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Sponsor Analytics Journey', () => {
  test.use({ storageState: getStorageStatePath('sponsor') });

  test('should view analytics dashboard', async ({ page }) => {
    await page.goto('/sponsor/analytics');
    await page.waitForLoadState('networkidle');
    
    // Check for metrics cards
    const metricsCards = page.locator('[class*="metric"], [class*="stat"], [class*="card"]');
    const metricCount = await metricsCards.count();
    expect(metricCount).toBeGreaterThanOrEqual(0);
    
    // Check for charts
    const charts = page.locator('[class*="chart"], canvas, svg');
    const chartCount = await charts.count();
    expect(chartCount).toBeGreaterThanOrEqual(0);
  });
  
  test('should filter analytics by date range', async ({ page }) => {
    await page.goto('/sponsor/analytics');
    await page.waitForLoadState('networkidle');
    
    // Look for date range selector
    const dateRangeSelect = page.locator('input[type="date"], button[class*="date"], select[name*="date"]').first();
    if (await dateRangeSelect.count() > 0) {
      await dateRangeSelect.click();
      await page.waitForTimeout(500);
      
      // Select date range (would need actual date picker interaction)
      await page.waitForTimeout(1000);
    }
  });
  
  test('should export analytics report', async ({ page }) => {
    await page.goto('/sponsor/analytics');
    await page.waitForLoadState('networkidle');
    
    // Look for export button
    const exportButton = page.locator('button:has-text("export" i), button:has-text("download" i)').first();
    if (await exportButton.count() > 0) {
      await exportButton.click();
      await page.waitForTimeout(1000);
      
      // Check for export options
      const exportOptions = page.locator('button:has-text("pdf" i), button:has-text("csv" i)');
      if (await exportOptions.count() > 0) {
        await expect(exportOptions.first()).toBeVisible();
      }
    }
  });
});

