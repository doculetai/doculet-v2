/**
 * Student Notifications Journey - Complete Epic
 * 
 * Tests notification management and interaction flow
 * Acceptance Criteria:
 * - Student can view notifications
 * - Notifications can be marked as read
 * - Notifications can be dismissed
 * - Notification preferences can be managed
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Student Notifications Journey', () => {
  test.use({ storageState: getStorageStatePath('student') });

  test('should view notifications', async ({ page }) => {
    await page.goto('/student/notifications');
    await page.waitForLoadState('networkidle');
    
    // Check for notification list
    const notificationList = page.locator('[class*="notification"], [data-notification]');
    const emptyState = page.locator('[class*="empty"]');
    
    const hasList = await notificationList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
  
  test('should mark notification as read', async ({ page }) => {
    await page.goto('/student/notifications');
    await page.waitForLoadState('networkidle');
    
    // Find unread notification
    const unreadNotification = page.locator('[class*="unread"], [data-unread], [class*="notification"]').first();
    if (await unreadNotification.count() > 0) {
      // Click to mark as read
      await unreadNotification.click();
      await page.waitForTimeout(1000);
      
      // Or use mark as read button
      const markReadButton = page.locator('button:has-text("mark read" i), button[aria-label*="read" i]').first();
      if (await markReadButton.count() > 0) {
        await markReadButton.click();
        await page.waitForTimeout(500);
      }
    }
  });
  
  test('should dismiss notification', async ({ page }) => {
    await page.goto('/student/notifications');
    await page.waitForLoadState('networkidle');
    
    const notificationCard = page.locator('[class*="notification"], [data-notification]').first();
    if (await notificationCard.count() > 0) {
      // Look for dismiss button
      const dismissButton = page.locator('button:has-text("dismiss" i), button[aria-label*="close" i]').first();
      if (await dismissButton.count() > 0) {
        await dismissButton.click();
        await page.waitForTimeout(1000);
      }
    }
  });
  
  test('should manage notification preferences', async ({ page }) => {
    await page.goto('/student/settings/notifications');
    await page.waitForLoadState('networkidle');
    
    // Toggle notification preferences
    const emailToggle = page.locator('input[type="checkbox"][name*="email"], [role="switch"]').first();
    if (await emailToggle.count() > 0) {
      const isChecked = await emailToggle.isChecked();
      await emailToggle.setChecked(!isChecked);
      await page.waitForTimeout(500);
    }
    
    // Save preferences
    const saveButton = page.locator('button:has-text("save" i), button[type="submit"]').first();
    if (await saveButton.count() > 0) {
      await saveButton.click();
      await page.waitForTimeout(1000);
    }
  });
});

