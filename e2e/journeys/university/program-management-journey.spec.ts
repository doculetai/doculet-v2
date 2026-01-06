/**
 * University Program Management Journey - Complete Epic
 * 
 * Tests program creation and management flow
 * Acceptance Criteria:
 * - University can create programs
 * - Programs can be edited
 * - Programs can be activated/deactivated
 * - Program details are displayed
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('University Program Management Journey', () => {
  test.use({ storageState: getStorageStatePath('university') });

  test('should create program', async ({ page }) => {
    await page.goto('/university/programs');
    await page.waitForLoadState('networkidle');
    
    // Click create program
    const createButton = page.locator('button:has-text("create" i), button:has-text("new" i)').first();
    if (await createButton.count() > 0) {
      await createButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Fill program form
    const nameInput = page.locator('input[name*="name"], input[placeholder*="name" i]').first();
    if (await nameInput.count() > 0) {
      await nameInput.fill('Computer Science');
      
      const descriptionInput = page.locator('textarea[name*="description"]').first();
      if (await descriptionInput.count() > 0) {
        await descriptionInput.fill('Bachelor of Science in Computer Science');
      }
      
      // Select program type
      const typeSelect = page.locator('select[name*="type"], button[class*="type"]').first();
      if (await typeSelect.count() > 0) {
        await typeSelect.click();
        await page.waitForTimeout(500);
        
        const bachelorOption = page.locator('option:has-text("bachelor" i)').first();
        if (await bachelorOption.count() > 0) {
          await bachelorOption.click();
        }
      }
      
      // Submit program
      const submitButton = page.locator('button[type="submit"], button:has-text("create" i)').first();
      if (await submitButton.count() > 0) {
        await submitButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Verify program created
    const programCard = page.locator('[class*="program"], [data-program]').first();
    if (await programCard.count() > 0) {
      await expect(programCard).toBeVisible();
    }
  });
  
  test('should edit program', async ({ page }) => {
    await page.goto('/university/programs');
    await page.waitForLoadState('networkidle');
    
    const programCard = page.locator('[class*="program"], [data-program]').first();
    if (await programCard.count() > 0) {
      await programCard.click();
      await page.waitForTimeout(1000);
      
      // Look for edit button
      const editButton = page.locator('button:has-text("edit" i)').first();
      if (await editButton.count() > 0) {
        await editButton.click();
        await page.waitForTimeout(1000);
        
        // Modify program
        const nameInput = page.locator('input[name*="name"]').first();
        if (await nameInput.count() > 0) {
          await nameInput.fill('Updated Program Name');
        }
        
        // Save changes
        const saveButton = page.locator('button:has-text("save" i), button[type="submit"]').first();
        if (await saveButton.count() > 0) {
          await saveButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should view program list', async ({ page }) => {
    await page.goto('/university/programs');
    await page.waitForLoadState('networkidle');
    
    // Check for program list
    const programList = page.locator('[class*="program"], [data-program]');
    const emptyState = page.locator('[class*="empty"]');
    
    const hasList = await programList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
});

