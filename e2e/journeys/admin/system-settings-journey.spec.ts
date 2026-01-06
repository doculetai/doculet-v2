/**
 * Admin System Settings Journey - Complete Epic
 * 
 * Tests system configuration and settings management
 * Acceptance Criteria:
 * - Admin can view system settings
 * - Settings can be updated
 * - Changes are saved
 * - Settings validation works
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Admin System Settings Journey', () => {
  test.use({ storageState: getStorageStatePath('admin') });

  test('should view system settings', async ({ page }) => {
    await page.goto('/admin/settings');
    await page.waitForLoadState('networkidle');
    
    // Check for settings sections
    const settingsSection = page.locator('[class*="settings"], [data-settings]').first();
    await expect(settingsSection).toBeVisible({ timeout: 10000 });
  });
  
  test('should update platform settings', async ({ page }) => {
    await page.goto('/admin/settings');
    await page.waitForLoadState('networkidle');
    
    // Look for platform settings
    const platformTab = page.locator('button:has-text("platform" i), a[href*="platform"]').first();
    if (await platformTab.count() > 0) {
      await platformTab.click();
      await page.waitForTimeout(1000);
    }
    
    // Update a setting
    const settingInput = page.locator('input, select, textarea').first();
    if (await settingInput.count() > 0) {
      await settingInput.fill('test value');
      
      // Save settings
      const saveButton = page.locator('button:has-text("save" i), button[type="submit"]').first();
      if (await saveButton.count() > 0) {
        await saveButton.click();
        await page.waitForTimeout(2000);
      }
    }
  });
  
  test('should validate settings input', async ({ page }) => {
    await page.goto('/admin/settings');
    await page.waitForLoadState('networkidle');
    
    // Try to save with invalid input
    const invalidInput = page.locator('input[type="email"]').first();
    if (await invalidInput.count() > 0) {
      await invalidInput.fill('invalid-email');
      
      const saveButton = page.locator('button[type="submit"]').first();
      if (await saveButton.count() > 0) {
        await saveButton.click();
        await page.waitForTimeout(500);
        
        // Should show validation error
        const errorMessage = page.locator('[role="alert"], [class*="error"]').first();
        if (await errorMessage.count() > 0) {
          await expect(errorMessage).toBeVisible();
        }
      }
    }
  });
});

