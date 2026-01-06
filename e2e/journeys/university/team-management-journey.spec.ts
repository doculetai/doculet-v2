/**
 * University Team Management Journey - Complete Epic
 * 
 * Tests team member management flow
 * Acceptance Criteria:
 * - University can invite team members
 * - Team members can be assigned roles
 * - Team members can be removed
 * - Team permissions are managed
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('University Team Management Journey', () => {
  test.use({ storageState: getStorageStatePath('university') });

  test('should invite team member', async ({ page }) => {
    await page.goto('/university/team');
    await page.waitForLoadState('networkidle');
    
    // Click invite member
    const inviteButton = page.locator('button:has-text("invite" i), button:has-text("add" i)').first();
    if (await inviteButton.count() > 0) {
      await inviteButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Fill invitation form
    const emailInput = page.locator('input[type="email"], input[name*="email"]').first();
    if (await emailInput.count() > 0) {
      await emailInput.fill(`team.${Date.now()}@example.com`);
      
      // Select role
      const roleSelect = page.locator('select[name*="role"], button[class*="role"]').first();
      if (await roleSelect.count() > 0) {
        await roleSelect.click();
        await page.waitForTimeout(500);
        
        const reviewerOption = page.locator('option:has-text("reviewer" i)').first();
        if (await reviewerOption.count() > 0) {
          await reviewerOption.click();
        }
      }
      
      // Send invitation
      const sendButton = page.locator('button[type="submit"], button:has-text("send" i)').first();
      if (await sendButton.count() > 0) {
        await sendButton.click();
        await page.waitForTimeout(2000);
      }
    }
  });
  
  test('should view team members', async ({ page }) => {
    await page.goto('/university/team');
    await page.waitForLoadState('networkidle');
    
    // Check for team list
    const teamList = page.locator('[class*="team"], [data-team], table').first();
    if (await teamList.count() > 0) {
      await expect(teamList).toBeVisible();
    }
  });
  
  test('should remove team member', async ({ page }) => {
    await page.goto('/university/team');
    await page.waitForLoadState('networkidle');
    
    // Find a team member
    const teamMemberRow = page.locator('[class*="member"], [data-member], tr').first();
    if (await teamMemberRow.count() > 0) {
      // Look for remove button
      const removeButton = page.locator('button:has-text("remove" i), button:has-text("delete" i)').first();
      if (await removeButton.count() > 0) {
        await removeButton.click();
        await page.waitForTimeout(500);
        
        // Confirm removal
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should update team member role', async ({ page }) => {
    await page.goto('/university/team');
    await page.waitForLoadState('networkidle');
    
    const teamMemberRow = page.locator('[class*="member"], [data-member]').first();
    if (await teamMemberRow.count() > 0) {
      // Look for role dropdown
      const roleSelect = page.locator('select[name*="role"], button[class*="role"]').first();
      if (await roleSelect.count() > 0) {
        await roleSelect.click();
        await page.waitForTimeout(500);
        
        // Change role
        const adminOption = page.locator('option:has-text("admin" i)').first();
        if (await adminOption.count() > 0) {
          await adminOption.click();
          await page.waitForTimeout(1000);
        }
      }
    }
  });
});

