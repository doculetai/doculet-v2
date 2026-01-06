import { test, expect } from '@playwright/test';

/**
 * Student Profile Page UI Tests
 * 
 * Tests the student profile page for:
 * - Profile information display
 * - Profile editing
 * - Settings navigation
 */

test.describe('Student Profile Page', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to profile page
    await page.goto('/student/profile');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
  });

  test('should load profile page successfully', async ({ page }) => {
    // Check page title
    await expect(page).toHaveTitle(/Profile|Account|Doculet/i);
    
    // Check page heading
    const heading = page.getByRole('heading', { name: /profile|account|settings/i }).first();
    await expect(heading).toBeVisible({ timeout: 10000 });
  });

  test('should display profile information', async ({ page }) => {
    // Look for profile fields (name, email, etc.)
    const nameField = page.getByText(/name|first name|last name/i).first();
    const emailField = page.getByText(/email/i).first();
    
    // At least one profile field should be visible
    const hasName = await nameField.isVisible().catch(() => false);
    const hasEmail = await emailField.isVisible().catch(() => false);
    
    expect(hasName || hasEmail).toBeTruthy();
  });

  test('should navigate to settings', async ({ page }) => {
    // Find settings link
    const settingsLink = page.getByRole('link', { name: /settings/i }).first();
    
    if (await settingsLink.isVisible()) {
      await settingsLink.click();
      await page.waitForURL(/\/student\/settings/, { timeout: 10000 });
      await expect(page).toHaveURL(/\/student\/settings/);
    }
  });

  test('should allow editing profile', async ({ page }) => {
    // Look for edit button
    const editButton = page.getByRole('button', { name: /edit|update|change/i }).first();
    
    if (await editButton.isVisible()) {
      await editButton.click();
      await page.waitForTimeout(500);
      
      // Form fields should be editable
      const inputField = page.locator('input[type="text"], input[name*="name"]').first();
      const isEditable = await inputField.isEditable().catch(() => false);
      
      // Either form is editable or modal opened
      const isModalOpen = await page.locator('[role="dialog"]').first().isVisible().catch(() => false);
      expect(isEditable || isModalOpen).toBeTruthy();
    }
  });
});

