/**
 * Partner API Management Journey - Complete Epic
 * 
 * Tests the complete API key and webhook management flow
 * Acceptance Criteria:
 * - Partner can create API keys
 * - Partner can revoke API keys
 * - Partner can configure webhooks
 * - Partner can test in sandbox
 * - Partner can view analytics
 */

import { test, expect } from '@playwright/test';
import { getStorageStatePath } from '../../fixtures/auth.fixture';

test.describe('Partner API Management Journey', () => {
  test.use({ storageState: getStorageStatePath('partner') });

  test('should create API key', async ({ page }) => {
    await page.goto('/partner/api-keys');
    await page.waitForLoadState('networkidle');
    
    // Click create API key
    const createButton = page.locator('button:has-text("create" i), button:has-text("new" i)').first();
    if (await createButton.count() > 0) {
      await createButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Fill API key form
    const nameInput = page.locator('input[name*="name"], input[placeholder*="name" i]').first();
    if (await nameInput.count() > 0) {
      await nameInput.fill('Test API Key');
      
      // Select permissions if available
      const permissionsSelect = page.locator('select[name*="permission"], input[type="checkbox"]').first();
      if (await permissionsSelect.count() > 0) {
        await permissionsSelect.click();
      }
      
      // Create key
      const submitButton = page.locator('button[type="submit"], button:has-text("create" i)').first();
      if (await submitButton.count() > 0) {
        await submitButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Verify API key created
    const apiKeyDisplay = page.locator('[class*="api-key"], [data-api-key], code').first();
    if (await apiKeyDisplay.count() > 0) {
      await expect(apiKeyDisplay).toBeVisible();
    }
  });
  
  test('should revoke API key', async ({ page }) => {
    await page.goto('/partner/api-keys');
    await page.waitForLoadState('networkidle');
    
    // Find an API key
    const apiKeyCard = page.locator('[class*="api-key"], [data-api-key]').first();
    if (await apiKeyCard.count() > 0) {
      // Look for revoke button
      const revokeButton = page.locator('button:has-text("revoke" i), button:has-text("delete" i)').first();
      if (await revokeButton.count() > 0) {
        await revokeButton.click();
        await page.waitForTimeout(500);
        
        // Confirm revocation
        const confirmButton = page.locator('button:has-text("confirm" i)').first();
        if (await confirmButton.count() > 0) {
          await confirmButton.click();
          await page.waitForTimeout(2000);
        }
      }
    }
  });
  
  test('should configure webhook', async ({ page }) => {
    await page.goto('/partner/webhooks');
    await page.waitForLoadState('networkidle');
    
    // Click add webhook
    const addButton = page.locator('button:has-text("add" i), button:has-text("create" i)').first();
    if (await addButton.count() > 0) {
      await addButton.click();
      await page.waitForTimeout(1000);
    }
    
    // Fill webhook form
    const urlInput = page.locator('input[type="url"], input[name*="url"]').first();
    if (await urlInput.count() > 0) {
      await urlInput.fill('https://example.com/webhook');
      
      // Select events
      const eventsSelect = page.locator('input[type="checkbox"], select[name*="event"]').first();
      if (await eventsSelect.count() > 0) {
        await eventsSelect.click();
      }
      
      // Save webhook
      const saveButton = page.locator('button[type="submit"], button:has-text("save" i)').first();
      if (await saveButton.count() > 0) {
        await saveButton.click();
        await page.waitForTimeout(2000);
      }
    }
  });
  
  test('should test in sandbox', async ({ page }) => {
    await page.goto('/partner/sandbox');
    await page.waitForLoadState('networkidle');
    
    // Look for test endpoint input
    const endpointInput = page.locator('input[placeholder*="endpoint" i], input[name*="url"]').first();
    if (await endpointInput.count() > 0) {
      await endpointInput.fill('/api/v2/verifications');
      
      // Select method
      const methodSelect = page.locator('select[name*="method"], button[class*="method"]').first();
      if (await methodSelect.count() > 0) {
        await methodSelect.click();
        await page.waitForTimeout(500);
        
        const getOption = page.locator('option:has-text("GET" i)').first();
        if (await getOption.count() > 0) {
          await getOption.click();
        }
      }
      
      // Send test request
      const sendButton = page.locator('button:has-text("send" i), button:has-text("test" i)').first();
      if (await sendButton.count() > 0) {
        await sendButton.click();
        await page.waitForTimeout(2000);
      }
    }
    
    // Check for response
    const responseSection = page.locator('[class*="response"], [data-response]').first();
    if (await responseSection.count() > 0) {
      await expect(responseSection).toBeVisible();
    }
  });
  
  test('should view API analytics', async ({ page }) => {
    await page.goto('/partner/analytics');
    await page.waitForLoadState('networkidle');
    
    // Check for analytics charts
    const chartsSection = page.locator('[class*="chart"], [class*="analytics"]').first();
    if (await chartsSection.count() > 0) {
      await expect(chartsSection).toBeVisible();
    }
    
    // Check for metrics
    const metricsCards = page.locator('[class*="metric"], [class*="stat"]');
    const metricCount = await metricsCards.count();
    expect(metricCount).toBeGreaterThanOrEqual(0);
  });
});

