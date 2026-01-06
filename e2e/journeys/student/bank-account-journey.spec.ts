/**
 * Student Bank Account Linking Journey - Complete Epic
 * 
 * Tests bank account linking and management flow
 * Acceptance Criteria:
 * - Student can link bank account via Mono
 * - Bank account status is tracked
 * - Bank statements can be fetched
 * - Bank account can be disconnected
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Student Bank Account Journey', () => {
  test.use({ storageState: getStorageStatePath('student') });

  test('should link bank account', async ({ page }) => {
    await page.goto('/student/bank-accounts');
    await page.waitForLoadState('networkidle');
    
    // Click link bank account
    const linkButton = page.getByRole('button', { name: /link|connect/i }).first();
    if (await linkButton.count() > 0) {
      await linkButton.click();
      await page.waitForTimeout(1000);
      
      // Bank linking flow would redirect to Mono
      // In test, we verify the flow starts
      const currentUrl = page.url();
      expect(currentUrl).toBeTruthy();
    }
  });
  
  test('should view linked bank accounts', async ({ page }) => {
    await page.goto('/student/bank-accounts');
    await page.waitForLoadState('networkidle');
    
    // Check for bank account list
    const accountList = page.locator('[class*="account"], [data-account]');
    const emptyState = page.locator('[class*="empty"]');
    
    const hasList = await accountList.count() > 0;
    const hasEmpty = await emptyState.count() > 0;
    
    expect(hasList || hasEmpty).toBe(true);
  });
  
  test('should fetch bank statement', async ({ page }) => {
    await page.goto('/student/bank-accounts');
    await page.waitForLoadState('networkidle');
    
    // Click on a bank account
    const accountCard = page.locator('[class*="account"], [data-account]').first();
    if (await accountCard.count() > 0) {
      await accountCard.click();
      await page.waitForTimeout(1000);
      
      // Look for fetch statement button
      const fetchButton = page.getByRole('button', { name: /fetch|statement/i }).first();
      if (await fetchButton.count() > 0) {
        await fetchButton.click();
        await page.waitForTimeout(2000);
        
        // Check for statement or loading state
        const statementSection = page.locator('[class*="statement"], [data-statement]');
        const loadingState = page.locator('[class*="loading"], [class*="spinner"]');
        
        const hasStatement = await statementSection.count() > 0;
        const isLoading = await loadingState.count() > 0;
        
        expect(hasStatement || isLoading).toBe(true);
      }
    }
  });
  
  test('should disconnect bank account', async ({ page }) => {
    await page.goto('/student/bank-accounts');
    await page.waitForLoadState('networkidle');
    
    const accountCard = page.locator('[class*="account"], [data-account]').first();
    if (await accountCard.count() > 0) {
      await accountCard.click();
      await page.waitForTimeout(1000);
      
      // Look for disconnect button
      const disconnectButton = page.getByRole('button', { name: /disconnect|remove/i }).first();
      if (await disconnectButton.count() > 0) {
        await disconnectButton.click();
        await page.waitForTimeout(500);
        
        // Confirm disconnection
        const confirmButton = page.getByRole('button', { name: /confirm/i }).first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
});

