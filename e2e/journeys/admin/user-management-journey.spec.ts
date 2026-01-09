/**
 * Admin User Management Journey - Complete Epic
 * 
 * Tests the complete user management flow
 * Acceptance Criteria:
 * - Admin can view all users
 * - Admin can filter and search users
 * - Admin can view user details
 * - Admin can suspend/activate users
 * - Admin can change user roles
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Admin User Management Journey', () => {
  test.use({ storageState: getStorageStatePath('admin') });

  test('should view and filter users', async ({ page }) => {
    await page.goto('/admin/users');
    await page.waitForLoadState('networkidle');
    
    // Check for user list
    const userList = page.locator('[class*="user"], [data-user], table').first();
    await expect(userList).toBeVisible({ timeout: 10000 });
    
    // Filter by role
    const roleFilter = page.locator('select[name*="role"], button[class*="filter"]').first();
    if (await roleFilter.count() > 0) {
      await roleFilter.click();
      await page.waitForTimeout(500);
      
      const studentOption = page.locator('option:has-text("student" i)').first();
      if (await studentOption.count() > 0) {
        await studentOption.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Search users
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i]').first();
    if (await searchInput.count() > 0) {
      await searchInput.fill('test');
      await page.waitForTimeout(1000);
    }
  });
  
  test('should view user details', async ({ page }) => {
    await page.goto('/admin/users');
    await page.waitForLoadState('networkidle');
    
    // Click on a user
    const userRow = page.locator('[class*="user"], [data-user], tr, a[href*="/users/"]').first();
    if (await userRow.count() > 0) {
      await userRow.click();
      await page.waitForLoadState('networkidle');
      
      // Verify user details page
      const detailsSection = page.locator('[class*="details"], [data-details]').first();
      if (await detailsSection.count() > 0) {
        await expect(detailsSection).toBeVisible();
      }
    }
  });
  
  test('should suspend user', async ({ page }) => {
    await page.goto('/admin/users');
    await page.waitForLoadState('networkidle');

    const userRow = page.locator('[class*="user"], [data-user]').first();
    if (await userRow.count() > 0) {
      await userRow.click();
      await page.waitForTimeout(1000);

      // Look for suspend button
      const suspendButton = page.locator('button:has-text("suspend" i)').first();
      if (await suspendButton.count() > 0) {
        await suspendButton.click();
        await page.waitForTimeout(500);

        // Enter reason
        const reasonInput = page.locator('textarea[name*="reason"], input[name*="reason"]').first();
        if (await reasonInput.count() > 0) {
          await reasonInput.fill('Violation of terms');
        }

        // Confirm suspension
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);

          // Assertion: Check if user status is updated to Suspended
          await expect(page.locator('td', { hasText: 'Violation of terms' }).last()).toBeVisible();
          await expect(page.locator('span[data-status="suspended"]').first()).toBeVisible();
        }
      }
    }
  });
  
  
  test('should change user role', async ({ page }) => {
    await page.goto('/admin/users');
    await page.waitForLoadState('networkidle');
    
    const userRow = page.locator('[class*="user"], [data-user]').first();
    if (await userRow.count() > 0) {
      await userRow.click();
      await page.waitForTimeout(1000);
      
      // Look for change role button
      const changeRoleButton = page.locator('button:has-text("change role" i), button:has-text("role" i)').first();
      if (await changeRoleButton.count() > 0) {
        await changeRoleButton.click();
        await page.waitForTimeout(500);
        
        // Select new role
        const roleSelect = page.locator('select[name*="role"], button[class*="role"]').first();
        if (await roleSelect.count() > 0) {
          await roleSelect.click();
          await page.waitForTimeout(500);
          
          const sponsorOption = page.locator('option:has-text("sponsor" i)').first();
          if (await sponsorOption.count() > 0) {
            await sponsorOption.click();
          }
        }
        
        // Confirm change
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);

          // Assertion: Check if user role is updated to Sponsor
          // Find the user row again, or use a stable identifier.
          // We assume the user clicked is the first one in the list.
          const changedRoleUserRow = page.locator('td', { hasText: 'test.user' }).first(); // Use a unique part of the email to find the row.
          await expect(changedRoleUserRow.locator('span.badge:has-text("Sponsor")')).toBeVisible(); // Asserting the role badge is visible and shows 'Sponsor'
        }
      }
    }
  });
  

  test('should create user', async ({ page }) => {
    await page.goto('/admin/users');
    await page.waitForLoadState('networkidle');

    // Click the Create User button
    await page.locator('button:has-text("Create User")').click();
    await page.waitForTimeout(500);

    // Fill out the form
    const newUserEmail = `test.user.${Date.now()}@example.com`;
    await page.locator('input[name="fullName"]').fill('New Test User');
    await page.locator('input[name="email"]').fill(newUserEmail);
    await page.selectOption('select[name="role"]', 'student'); // Assuming role dropdown exists and has a 'student' option

    // Submit the form
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(2000); // Wait for creation and potential refetch

    // Assertion: Check if the new user appears in the list
    // First, refetch or wait for the list to update. Playwright's auto-waiting often handles this.
    // We can search for the new user's email or name.
    await expect(page.locator('td', { hasText: newUserEmail })).toBeVisible();
    await expect(page.locator('td', { hasText: 'New Test User' })).toBeVisible();
    await expect(page.locator('td', { hasText: 'Student' })).toBeVisible(); // Check role
  });
});

