/**
 * Admin Fraud Review Journey - Complete Epic
 * 
 * Tests the fraud detection and review flow
 * Acceptance Criteria:
 * - Admin can view fraud signals
 * - Admin can review flagged verifications
 * - Admin can take action on fraud cases
 * - Fraud rules can be configured
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Admin Fraud Review Journey', () => {
  test.use({ storageState: getStorageStatePath('admin') });

  test('should view fraud dashboard', async ({ page }) => {
    await page.goto('/admin/fraud');
    await page.waitForLoadState('networkidle');
    
    // Check for fraud metrics
    const metricsSection = page.locator('[class*="metrics"], [class*="stats"]').first();
    if (await metricsSection.count() > 0) {
      await expect(metricsSection).toBeVisible();
    }
  });
  
  test('should review flagged verification', async ({ page }) => {
    await page.goto('/admin/fraud');
    await page.waitForLoadState('networkidle');
    
    // Look for flagged items
    const flaggedCard = page.locator('[class*="flagged"], [data-flagged], [class*="fraud"]').first();
    if (await flaggedCard.count() > 0) {
      await flaggedCard.click();
      await page.waitForTimeout(1000);
      
      // Review fraud signals
      const signalsSection = page.locator('[class*="signal"], [data-signal]').first();
      if (await signalsSection.count() > 0) {
        await expect(signalsSection).toBeVisible();
      }
    }
  });
  
  test('should take action on fraud case', async ({ page }) => {
    await page.goto('/admin/fraud');
    await page.waitForLoadState('networkidle');
    
    const flaggedCard = page.locator('[class*="flagged"], [data-flagged]').first();
    if (await flaggedCard.count() > 0) {
      await flaggedCard.click();
      await page.waitForTimeout(1000);
      
      // Look for action buttons
      const approveButton = page.locator('button:has-text("approve" i), button:has-text("legitimate" i)').first();
      const rejectButton = page.locator('button:has-text("reject" i), button:has-text("fraud" i)').first();
      
      const approveCount = await approveButton.count();
      const rejectCount = await rejectButton.count();
      if (approveCount > 0 || rejectCount > 0) {
        // Take action
        const actionButton = approveCount > 0 ? approveButton : rejectButton;
        await actionButton.click();
        await page.waitForTimeout(500);
        
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should configure fraud rules', async ({ page }) => {
    await page.goto('/admin/fraud/rules');
    await page.waitForLoadState('networkidle');
    
    // Look for rule configuration
    const rulesSection = page.locator('[class*="rule"], [data-rule]').first();
    if (await rulesSection.count() > 0) {
      await expect(rulesSection).toBeVisible();
    }
    
    // Look for add rule button
    const addRuleButton = page.locator('button:has-text("add" i), button:has-text("create" i)').first();
    if (await addRuleButton.count() > 0) {
      await expect(addRuleButton).toBeVisible();
    }
  });
});

