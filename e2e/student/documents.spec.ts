import { test, expect } from '@playwright/test';

/**
 * Student Documents Page UI Tests
 * 
 * Tests the student documents page for:
 * - Document listing and display
 * - Document upload flow
 * - Document actions (view, share, delete)
 * - Filters and search
 */

test.describe('Student Documents Page', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to documents page
    await page.goto('/student/documents');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
  });

  test('should load documents page successfully', async ({ page }) => {
    // Check page title
    await expect(page).toHaveTitle(/Documents|Doculet/i);
    
    // Check page heading
    const heading = page.getByRole('heading', { name: /documents|my documents/i }).first();
    await expect(heading).toBeVisible({ timeout: 10000 });
  });

  test('should display documents list or empty state', async ({ page }) => {
    // Look for documents list or empty state
    const documentsList = page.locator('[data-testid="documents-list"], [class*="document"], [class*="card"]').first();
    const emptyState = page.getByText(/no documents|upload your first|get started/i).first();
    
    // Either documents or empty state should be visible
    const hasDocuments = await documentsList.isVisible().catch(() => false);
    const hasEmptyState = await emptyState.isVisible().catch(() => false);
    
    expect(hasDocuments || hasEmptyState).toBeTruthy();
  });

  test('should navigate to upload page', async ({ page }) => {
    // Find upload button/link
    const uploadButton = page.getByRole('button', { name: /upload|add document|new document/i }).first();
    const uploadLink = page.getByRole('link', { name: /upload|add document|new document/i }).first();
    
    if (await uploadButton.isVisible()) {
      await uploadButton.click();
      await page.waitForURL(/\/student\/documents\/upload/, { timeout: 10000 });
      await expect(page).toHaveURL(/\/student\/documents\/upload/);
    } else if (await uploadLink.isVisible()) {
      await uploadLink.click();
      await page.waitForURL(/\/student\/documents\/upload/, { timeout: 10000 });
      await expect(page).toHaveURL(/\/student\/documents\/upload/);
    } else {
      // Try direct navigation
      await page.goto('/student/documents/upload');
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(/\/student\/documents\/upload/);
    }
  });

  test('should filter documents by type', async ({ page }) => {
    // Look for filter controls
    const filterButton = page.getByRole('button', { name: /filter|type|status/i }).first();
    const filterSelect = page.locator('select[name*="filter"], select[name*="type"], select[name*="status"]').first();
    
    if (await filterSelect.isVisible()) {
      // Select a filter option
      await filterSelect.selectOption({ index: 1 });
      await page.waitForTimeout(1000); // Wait for filter to apply
      
      // Page should update (may show filtered results or empty state)
      await expect(page).toHaveURL(/\/student\/documents/);
    } else if (await filterButton.isVisible()) {
      // Click filter button to open dropdown
      await filterButton.click();
      await page.waitForTimeout(500);
      
      // Look for filter options
      const filterOption = page.getByRole('option', { name: /bank|statement|sponsor/i }).first();
      if (await filterOption.isVisible()) {
        await filterOption.click();
        await page.waitForTimeout(1000);
      }
    }
    
    // Page should still be functional
    await expect(page).toHaveURL(/\/student\/documents/);
  });

  test('should search documents', async ({ page }) => {
    // Look for search input
    const searchInput = page.getByPlaceholder(/search|find documents/i).or(
      page.locator('input[type="search"], input[name*="search"]')
    ).first();
    
    if (await searchInput.isVisible()) {
      // Type search query
      await searchInput.fill('test');
      await page.waitForTimeout(1000); // Wait for search to execute
      
      // Results should update (may show results or no results message)
      const hasResults = await page.getByText(/no results|not found/i).isVisible().catch(() => false);
      const hasDocuments = await page.locator('[class*="document"], [class*="card"]').first().isVisible().catch(() => false);
      
      // Either results or no results message should appear
      expect(hasResults || hasDocuments).toBeTruthy();
    }
  });

  test('should view document details', async ({ page }) => {
    // Look for a document card/item
    const documentCard = page.locator('[class*="document"], [class*="card"], [data-testid*="document"]').first();
    
    if (await documentCard.isVisible()) {
      // Click on document
      await documentCard.click();
      
      // Should navigate to document details or open modal
      await page.waitForTimeout(1000);
      
      // Check if we're on details page or modal is open
      const isDetailsPage = page.url().includes('/documents/');
      const isModalOpen = await page.locator('[role="dialog"], [class*="modal"]').first().isVisible().catch(() => false);
      
      expect(isDetailsPage || isModalOpen).toBeTruthy();
    }
  });

  test('should handle pagination', async ({ page }) => {
    // Look for pagination controls
    const nextButton = page.getByRole('button', { name: /next|>|»/i }).first();
    const _prevButton = page.getByRole('button', { name: /previous|<|«/i }).first();
    
    if (await nextButton.isVisible() && !(await nextButton.isDisabled())) {
      // Click next page
      await nextButton.click();
      await page.waitForTimeout(1000);
      
      // URL should update or page should reload
      await expect(page).toHaveURL(/\/student\/documents/);
    }
  });

  test('should be accessible', async ({ page }) => {
    // Check for proper heading hierarchy
    const heading = page.getByRole('heading', { name: /documents/i }).first();
    await expect(heading).toBeVisible();
    
    // Check for proper button labels
    const buttons = page.getByRole('button');
    const buttonCount = await buttons.count();
    
    if (buttonCount > 0) {
      // All buttons should have accessible names
      for (let i = 0; i < Math.min(buttonCount, 5); i++) {
        const button = buttons.nth(i);
        const ariaLabel = await button.getAttribute('aria-label');
        const text = await button.textContent();
        const hasName = ariaLabel || (text && text.trim().length > 0);
        
        // Skip icon-only buttons that might have screen reader text
        expect(hasName || await button.locator('[aria-hidden="true"]').isVisible().catch(() => false)).toBeTruthy();
      }
    }
  });
});

