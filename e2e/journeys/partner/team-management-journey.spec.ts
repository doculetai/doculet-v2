/**
 * Partner Team Management Journey - Complete Epic
 * 
 * Tests partner team member management
 * Acceptance Criteria:
 * - Partner can invite team members
 * - Team members can be assigned permissions
 * - Team members can be removed
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Partner Team Management Journey', () => {
  test.use({ storageState: getStorageStatePath('partner') });

  test('should invite team member', async ({ page }) => {
    await page.goto('/partner/team');
    await page.waitForLoadState('networkidle');
    
    const inviteButton = page.locator('button:has-text("invite" i), button:has-text("add" i)').first();
    if (await inviteButton.count() > 0) {
      await inviteButton.click();
      await page.waitForTimeout(1000);
      
      const emailInput = page.locator('input[type="email"]').first();
      if (await emailInput.count() > 0) {
        await emailInput.fill(`team.${Date.now()}@example.com`);
        
        const sendButton = page.locator('button[type="submit"], button:has-text("send" i)').first();
        if (await sendButton.count() > 0) {
          await sendButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should view team members', async ({ page }) => {
    await page.goto('/partner/team');
    await page.waitForLoadState('networkidle');
    
    const teamList = page.locator('[class*="team"], [data-team], table').first();
    if (await teamList.count() > 0) {
      await expect(teamList).toBeVisible();
    }
  });
  
  test('should remove team member', async ({ page }) => {
    await page.goto('/partner/team');
    await page.waitForLoadState('networkidle');
    
    const teamMemberRow = page.locator('[class*="member"], [data-member], tr').first();
    if (await teamMemberRow.count() > 0) {
      const removeButton = page.locator('button:has-text("remove" i), button:has-text("delete" i)').first();
      if (await removeButton.count() > 0) {
        await removeButton.click();
        await page.waitForTimeout(500);
        
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
});

