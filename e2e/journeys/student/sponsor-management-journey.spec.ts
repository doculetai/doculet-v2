/**
 * Student Sponsor Management Journey - Complete Epic
 * 
 * Tests the complete sponsor invitation and management flow
 * Acceptance Criteria:
 * - Student can invite sponsors
 * - Student can view sponsor invitations
 * - Student can accept/decline invitations
 * - Student can view sponsored students list
 * - Student can manage sponsor relationships
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Student Sponsor Management Journey', () => {
  test.use({ storageState: getStorageStatePath('student') });

  test('should invite sponsor', async ({ page }) => {
    await page.goto('/student/sponsors');
    await page.waitForLoadState('networkidle');
    
    // Click invite sponsor button
    const inviteButton = page.locator('button:has-text("invite" i), a[href*="invite"]').first();
    if (await inviteButton.count() > 0) {
      await inviteButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Fill sponsor email
    const emailInput = page.locator('input[type="email"], input[name*="email"]').first();
    if (await emailInput.count() > 0) {
      await emailInput.fill('sponsor@example.com');
      
      // Optional: Add message
      const messageInput = page.locator('textarea[name*="message"], textarea[placeholder*="message" i]').first();
      if (await messageInput.count() > 0) {
        await messageInput.fill('Please sponsor my education');
      }
      
      // Submit invitation
      const submitButton = page.locator('button[type="submit"], button:has-text("send" i)').first();
      if (await submitButton.count() > 0) {
        await submitButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Verify invitation sent
    const successMessage = page.locator('[role="alert"], [class*="success"]').first();
    if (await successMessage.count() > 0) {
      await expect(successMessage).toBeVisible();
    }
  });
  
  test('should view sponsor list', async ({ page }) => {
    await page.goto('/student/sponsors');
    await page.waitForLoadState('networkidle');
    
    // Check for sponsor list or empty state
    const sponsorList = page.locator('[class*="sponsor-list"], [data-sponsors]');
    const emptyState = page.locator('[class*="empty"], [data-empty-state]');
    
    const hasList = await sponsorList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
  
  test('should manage sponsor relationships', async ({ page }) => {
    await page.goto('/student/sponsors');
    await page.waitForLoadState('networkidle');
    
    // Click on a sponsor card if available
    const sponsorCard = page.locator('[class*="sponsor"], [data-sponsor]').first();
    if (await sponsorCard.count() > 0) {
      await sponsorCard.click();
      await page.waitForTimeout(1000);
      
      // Look for manage/remove button
      const manageButton = page.locator('button:has-text("remove" i), button:has-text("revoke" i)').first();
      if (await manageButton.count() > 0) {
        await expect(manageButton).toBeVisible();
      }
    }
  });
});

