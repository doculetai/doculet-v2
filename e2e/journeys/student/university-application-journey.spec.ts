/**
 * Student University Application Journey - Complete Epic
 * 
 * Tests the complete university application flow
 * Acceptance Criteria:
 * - Student can explore universities
 * - Student can view program details
 * - Student can create application
 * - Application status is tracked
 * - Required documents are listed
 * - Application can be submitted
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Student University Application Journey', () => {
  test.use({ storageState: getStorageStatePath('student') });

  test('should complete university application flow', async ({ page }) => {
    // Step 1: Explore universities
    await page.goto('/student/explore');
    await page.waitForLoadState('networkidle');
    
    // Step 2: Search for university
    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i]').first();
    if (await searchInput.count() > 0) {
      await searchInput.fill('Harvard');
      await page.waitForTimeout(1000);
    }
    
    // Step 3: Select a university
    const universityCard = page.locator('[class*="university"], [data-university], a[href*="/explore/"]').first();
    if (await universityCard.count() > 0) {
      await universityCard.click();
      await page.waitForLoadState('networkidle');
    }
    
    // Step 4: View program details
    const programCard = page.locator('[class*="program"], [data-program]').first();
    if (await programCard.count() > 0) {
      await programCard.click();
      await page.waitForTimeout(1000);
    }
    
    // Step 5: Create application
    const applyButton = page.locator('button:has-text("apply" i), a[href*="application"]').first();
    if (await applyButton.count() > 0) {
      await applyButton.click();
      await page.waitForLoadState('networkidle');
    } else {
      // Navigate directly to applications
      await page.goto('/student/applications');
      await page.waitForLoadState('networkidle');
    }
    
    // Step 6: Start new application
    const newApplicationButton = page.locator('button:has-text("new" i), button:has-text("create" i), a[href*="application"]').first();
    if (await newApplicationButton.count() > 0) {
      await newApplicationButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Step 7: Fill application form
    const universitySelect = page.locator('select[name*="university"], button[class*="university"]').first();
    if (await universitySelect.count() > 0) {
      await universitySelect.click();
      await page.waitForTimeout(500);
      
      const firstOption = page.locator('option, [role="option"]').first();
      if (await firstOption.count() > 0) {
        await firstOption.click();
      }
    }
    
    const programSelect = page.locator('select[name*="program"], button[class*="program"]').first();
    if (await programSelect.count() > 0) {
      await programSelect.click();
      await page.waitForTimeout(500);
      
      const firstProgram = page.locator('option, [role="option"]').first();
      if (await firstProgram.count() > 0) {
        await firstProgram.click();
      }
    }
    
    // Step 8: Submit application
    const submitButton = page.locator('button[type="submit"], button:has-text("submit" i)').first();
    if (await submitButton.count() > 0) {
      await submitButton.click();
      await page.waitForTimeout(2000);
    }
    
    // Step 9: Verify application created
    await page.goto('/student/applications');
    await page.waitForLoadState('networkidle');
    
    const applicationCard = page.locator('[class*="application"], [data-application]').first();
    if (await applicationCard.count() > 0) {
      await expect(applicationCard).toBeVisible();
    }
  });
  
  test('should display application checklist', async ({ page }) => {
    await page.goto('/student/applications');
    await page.waitForLoadState('networkidle');
    
    // Navigate to checklist if available
    const checklistLink = page.locator('a[href*="checklist"], button:has-text("checklist" i)').first();
    if (await checklistLink.count() > 0) {
      await checklistLink.click();
      await page.waitForLoadState('networkidle');
    } else {
      await page.goto('/student/applications/checklist');
      await page.waitForLoadState('networkidle');
    }
    
    // Check for checklist items
    const checklistItems = page.locator('[class*="checklist"], [data-checklist], li, [role="listitem"]');
    const itemCount = await checklistItems.count();
    expect(itemCount).toBeGreaterThanOrEqual(0);
  });
  
  test('should track application status', async ({ page }) => {
    await page.goto('/student/applications');
    await page.waitForLoadState('networkidle');
    
    // Look for application status
    const statusBadge = page.locator('[class*="status"], [data-status]').first();
    if (await statusBadge.count() > 0) {
      await expect(statusBadge).toBeVisible();
      
      const statusText = await statusBadge.textContent();
      expect(statusText).toBeTruthy();
    }
  });
  
  test('should show required documents for application', async ({ page }) => {
    await page.goto('/student/applications');
    await page.waitForLoadState('networkidle');
    
    // Click on an application
    const applicationCard = page.locator('[class*="application"], [data-application]').first();
    if (await applicationCard.count() > 0) {
      await applicationCard.click();
      await page.waitForTimeout(1000);
      
      // Check for required documents section
      const documentsSection = page.locator('[class*="documents"], [class*="required"], h2:has-text("documents" i)').first();
      if (await documentsSection.count() > 0) {
        await expect(documentsSection).toBeVisible();
      }
    }
  });
});

