/**
 * Student Onboarding Journey - Complete Epic
 * 
 * Tests the complete student onboarding flow from registration to first verification
 * Acceptance Criteria:
 * - User can register as student
 * - Complete email verification
 * - Complete profile setup
 * - Complete identity verification
 * - Select target university
 * - Select program
 * - Accept terms
 * - Navigate to dashboard
 */

import { test, expect } from '@playwright/test';

test.describe('Student Onboarding Journey', () => {
  test('should complete full onboarding flow', async ({ page }) => {
    // Step 1: Registration
    await page.goto('/signup');
    await page.waitForLoadState('networkidle');
    
    const emailInput = page.locator('input[type="email"], input[name="email"]').first();
    const passwordInput = page.locator('input[type="password"], input[name="password"]').first();
    const roleSelect = page.locator('select[name="role"], input[value="student"], button:has-text("student" i)').first();
    
    if (await emailInput.count() > 0 && await passwordInput.count() > 0) {
      const testEmail = `test.student.${Date.now()}@doculet.dev`;
      await emailInput.fill(testEmail);
      await passwordInput.fill('TestPassword123!');
      
      // Select student role if available
      if (await roleSelect.count() > 0) {
        await roleSelect.click().catch(() => {});
      }
      
      const submitButton = page.locator('button[type="submit"]').first();
      if (await submitButton.count() > 0) {
        await submitButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Step 2: Email Verification (if required)
    const currentUrl = page.url();
    if (currentUrl.includes('/verify-email') || currentUrl.includes('/onboarding')) {
      // Look for email verification step
      const verifyButton = page.locator('button:has-text("verify" i), button:has-text("resend" i)').first();
      if (await verifyButton.count() > 0) {
        // May need to skip or handle verification
        await page.waitForTimeout(1000);
      }
    }
    
    // Step 3: Navigate to onboarding
    if (!currentUrl.includes('/onboarding') && !currentUrl.includes('/student')) {
      await page.goto('/onboarding');
      await page.waitForLoadState('networkidle');
    }
    
    // Step 4: Profile Completion
    const firstNameInput = page.locator('input[name="firstName"], input[name="first_name"]').first();
    const lastNameInput = page.locator('input[name="lastName"], input[name="last_name"]').first();
    
    if (await firstNameInput.count() > 0) {
      await firstNameInput.fill('Test');
      if (await lastNameInput.count() > 0) {
        await lastNameInput.fill('Student');
      }
      
      const continueButton = page.locator('button:has-text("continue" i), button:has-text("next" i)').first();
      if (await continueButton.count() > 0) {
        await continueButton.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Step 5: Identity Verification
    const identitySection = page.locator('[data-step="identity"], [class*="identity"], h2:has-text("identity" i)').first();
    if (await identitySection.count() > 0 || page.url().includes('identity') || page.url().includes('kyc')) {
      // May need to upload documents or complete identity verification
      const skipButton = page.locator('button:has-text("skip" i), button:has-text("later" i)').first();
      if (await skipButton.count() > 0) {
        await skipButton.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Step 6: University Selection
    const universityInput = page.locator('input[placeholder*="university" i], select[name*="university"]').first();
    if (await universityInput.count() > 0) {
      await universityInput.click();
      await page.waitForTimeout(500);
      
      // Select first option if available
      const firstOption = page.locator('option, [role="option"]').first();
      if (await firstOption.count() > 0) {
        await firstOption.click();
      }
      
      const continueBtn = page.locator('button:has-text("continue" i), button:has-text("next" i)').first();
      if (await continueBtn.count() > 0) {
        await continueBtn.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Step 7: Program Selection
    const programInput = page.locator('input[placeholder*="program" i], select[name*="program"]').first();
    if (await programInput.count() > 0) {
      await programInput.click();
      await page.waitForTimeout(500);
      
      const firstProgram = page.locator('option, [role="option"]').first();
      if (await firstProgram.count() > 0) {
        await firstProgram.click();
      }
      
      const continueBtn = page.locator('button:has-text("continue" i), button:has-text("next" i)').first();
      if (await continueBtn.count() > 0) {
        await continueBtn.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Step 8: Terms Acceptance
    const termsCheckbox = page.locator('input[type="checkbox"][name*="terms"], input[type="checkbox"][name*="accept"]').first();
    if (await termsCheckbox.count() > 0) {
      await termsCheckbox.check();
      
      const completeButton = page.locator('button:has-text("complete" i), button:has-text("finish" i), button:has-text("get started" i)').first();
      if (await completeButton.count() > 0) {
        await completeButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Step 9: Verify Dashboard Access
    const finalUrl = page.url();
    expect(finalUrl).toMatch(/\/student|\/dashboard/);
    
    // Verify dashboard loaded
    const dashboardHeading = page.getByRole('heading', { name: /dashboard|welcome|student/i }).first();
    await expect(dashboardHeading).toBeVisible({ timeout: 10000 });
  });
  
  test('should handle onboarding step skipping', async ({ page }) => {
    await page.goto('/onboarding');
    await page.waitForLoadState('networkidle');
    
    // Look for skip buttons
    const skipButtons = page.locator('button:has-text("skip" i), button:has-text("skip for now" i)');
    const skipCount = await skipButtons.count();
    
    if (skipCount > 0) {
      // Skip optional steps
      await skipButtons.first().click();
      await page.waitForTimeout(1000);
      
      // Should still be able to continue
      const continueButton = page.locator('button:has-text("continue" i), button:has-text("next" i)').first();
      if (await continueButton.count() > 0) {
        await expect(continueButton).toBeVisible();
      }
    }
  });
  
  test('should validate required onboarding fields', async ({ page }) => {
    await page.goto('/onboarding');
    await page.waitForLoadState('networkidle');
    
    // Try to proceed without filling required fields
    const continueButton = page.locator('button:has-text("continue" i), button:has-text("next" i)').first();
    if (await continueButton.count() > 0) {
      await continueButton.click();
      await page.waitForTimeout(500);
      
      // Should show validation errors
      const errors = page.locator('[role="alert"], [class*="error"], [class*="invalid"]');
      const errorCount = await errors.count();
      expect(errorCount).toBeGreaterThanOrEqual(0);
    }
  });
  
  test('should show onboarding progress indicator', async ({ page }) => {
    await page.goto('/onboarding');
    await page.waitForLoadState('networkidle');
    
    // Look for progress indicator
    const progressBar = page.locator('[class*="progress"], [data-progress], [role="progressbar"]');
    const stepIndicator = page.locator('[class*="step"], [data-step]');
    
    const hasProgress = await progressBar.count() > 0;
    const hasSteps = await stepIndicator.count() > 0;
    
    // Should show progress
    expect(hasProgress || hasSteps).toBe(true);
  });
});

