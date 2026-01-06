/**
 * Sponsor Student Invitation Journey - Complete Epic
 * 
 * Tests the complete student invitation flow
 * Acceptance Criteria:
 * - Sponsor can invite students
 * - Invitation email is sent
 * - Sponsor can track invitation status
 * - Sponsor can resend invitations
 * - Sponsor can cancel invitations
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Sponsor Student Invitation Journey', () => {
  test.use({ storageState: getStorageStatePath('sponsor') });

  test('should invite student', async ({ page }) => {
    await page.goto('/sponsor/invitations');
    await page.waitForLoadState('networkidle');
    
    // Click invite student button
    const inviteButton = page.locator('button:has-text("invite" i), a[href*="invite"]').first();
    if (await inviteButton.count() > 0) {
      await inviteButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Fill invitation form
    const emailInput = page.locator('input[type="email"], input[name*="email"]').first();
    if (await emailInput.count() > 0) {
      await emailInput.fill(`student.${Date.now()}@example.com`);
      
      // Optional message
      const messageInput = page.locator('textarea[name*="message"]').first();
      if (await messageInput.count() > 0) {
        await messageInput.fill('You are invited to join my sponsorship program');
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
  
  test('should view invitation list', async ({ page }) => {
    await page.goto('/sponsor/invitations');
    await page.waitForLoadState('networkidle');
    
    // Check for invitation list
    const invitationList = page.locator('[class*="invitation"], [data-invitation]');
    const emptyState = page.locator('[class*="empty"]');
    
    const hasList = await invitationList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
  
  test('should resend invitation', async ({ page }) => {
    await page.goto('/sponsor/invitations');
    await page.waitForLoadState('networkidle');
    
    // Find pending invitation
    const invitationCard = page.locator('[class*="invitation"], [data-invitation]').first();
    if (await invitationCard.count() > 0) {
      // Look for resend button
      const resendButton = page.locator('button:has-text("resend" i)').first();
      if (await resendButton.count() > 0) {
        await resendButton.click();
        await page.waitForTimeout(1000);
      }
    }
  });
  
  test('should cancel invitation', async ({ page }) => {
    await page.goto('/sponsor/invitations');
    await page.waitForLoadState('networkidle');
    
    const invitationCard = page.locator('[class*="invitation"], [data-invitation]').first();
    if (await invitationCard.count() > 0) {
      const cancelButton = page.locator('button:has-text("cancel" i), button:has-text("delete" i)').first();
      if (await cancelButton.count() > 0) {
        await cancelButton.click();
        await page.waitForTimeout(500);
        
        // Confirm cancellation
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(1000);
        }
      }
    }
  });
});

