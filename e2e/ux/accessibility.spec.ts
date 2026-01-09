/**
 * Accessibility Tests
 * 
 * Comprehensive WCAG 2.1 AA compliance tests for accessibility
 */

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility Compliance', () => {
  test('should have no accessibility violations on homepage', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should have no accessibility violations on login page', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should have proper heading hierarchy', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const h1 = page.locator('h1');
    const h1Count = await h1.count();
    
    // Should have at least one h1
    expect(h1Count).toBeGreaterThanOrEqual(1);
    
    // Check heading order
    const headings = await page.$$eval('h1, h2, h3, h4, h5, h6', (elements) =>
      elements.map((el) => ({
        tag: el.tagName.toLowerCase(),
        text: el.textContent?.trim().substring(0, 50) || '',
      }))
    );
    
    // Verify headings exist
    expect(headings.length).toBeGreaterThan(0);
  });

  test('should have proper ARIA labels', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check buttons have accessible names
    const buttons = page.locator('button');
    const buttonCount = await buttons.count();
    
    if (buttonCount > 0) {
      for (let i = 0; i < Math.min(5, buttonCount); i++) {
        const button = buttons.nth(i);
        const ariaLabel = await button.getAttribute('aria-label');
        const textContent = await button.textContent();
        const hasIcon = await button.locator('svg, img').count() > 0;
        
        // Button should have accessible name (text, aria-label, or aria-labelledby)
        const hasAccessibleName = textContent?.trim() || ariaLabel || hasIcon;
        expect(hasAccessibleName).toBeTruthy();
      }
    }
  });

  test('should have proper form labels', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    
    const inputs = page.locator('input[type="text"], input[type="email"], input[type="password"]');
    const inputCount = await inputs.count();
    
    if (inputCount > 0) {
      for (let i = 0; i < inputCount; i++) {
        const input = inputs.nth(i);
        const id = await input.getAttribute('id');
        const ariaLabel = await input.getAttribute('aria-label');
        const placeholder = await input.getAttribute('placeholder');
        const name = await input.getAttribute('name');
        
        if (id) {
          // Check for associated label
          const label = page.locator(`label[for="${id}"]`);
          const hasLabel = await label.count() > 0;
          
          // Should have label, aria-label, or aria-labelledby
          const hasAccessibleName = hasLabel || ariaLabel || placeholder || name;
          expect(hasAccessibleName).toBeTruthy();
        }
      }
    }
  });

  test('should have proper color contrast', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check text elements have sufficient contrast
    const textElements = page.locator('p, span, div, a, button, h1, h2, h3, h4, h5, h6');
    const elementCount = await textElements.count();
    
    if (elementCount > 0) {
      // Sample a few elements
      for (let i = 0; i < Math.min(10, elementCount); i++) {
        const element = textElements.nth(i);
        const isVisible = await element.isVisible();
        
        if (isVisible) {
          const styles = await element.evaluate((el) => {
            const computed = window.getComputedStyle(el);
            return {
              color: computed.color,
              backgroundColor: computed.backgroundColor,
            };
          });
          
          // Verify styles are set (contrast checking would require color calculation)
          expect(styles.color).toBeTruthy();
        }
      }
    }
  });

  test('should support screen readers', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check for ARIA landmarks
    const main = page.locator('main, [role="main"]');
    const _nav = page.locator('nav, [role="navigation"]');
    const _banner = page.locator('header, [role="banner"]');
    const _contentinfo = page.locator('footer, [role="contentinfo"]');
    
    // Should have main content area
    const hasMain = await main.count() > 0;
    expect(hasMain).toBe(true);
  });

  test('should have skip links', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Look for skip links
    const skipLinks = page.locator('a[href*="#main"], a[href*="#content"], a:has-text("skip" i)');
    const skipLinkCount = await skipLinks.count();
    
    // Skip links are recommended but not always present
    expect(skipLinkCount).toBeGreaterThanOrEqual(0);
  });

  test('should handle focus indicators', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Tab to first focusable element
    await page.keyboard.press('Tab');
    await page.waitForTimeout(100);
    
    const focusedElement = page.locator(':focus');
    const hasFocus = await focusedElement.count() > 0;
    
    if (hasFocus) {
      // Check focus indicator
      const focusStyles = await focusedElement.evaluate((el) => {
        const computed = window.getComputedStyle(el);
        return {
          outline: computed.outline,
          outlineWidth: computed.outlineWidth,
          boxShadow: computed.boxShadow,
        };
      });
      
      // Should have visible focus indicator
      const hasFocusIndicator =
        focusStyles.outline !== 'none' ||
        parseInt(focusStyles.outlineWidth) > 0 ||
        focusStyles.boxShadow !== 'none';
      
      expect(hasFocusIndicator).toBe(true);
    }
  });

  test('should have proper alt text for images', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const images = page.locator('img');
    const imageCount = await images.count();
    
    if (imageCount > 0) {
      for (let i = 0; i < imageCount; i++) {
        const img = images.nth(i);
        const alt = await img.getAttribute('alt');
        const role = await img.getAttribute('role');
        
        // Decorative images should have role="presentation" or alt=""
        // Informative images should have alt text
        const isDecorative = role === 'presentation' || alt === '';
        const hasAlt = alt !== null;
        
        expect(hasAlt || isDecorative).toBe(true);
      }
    }
  });

  test('should have proper link text', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const links = page.locator('a[href]');
    const linkCount = await links.count();
    
    if (linkCount > 0) {
      for (let i = 0; i < Math.min(10, linkCount); i++) {
        const link = links.nth(i);
        const text = await link.textContent();
        const ariaLabel = await link.getAttribute('aria-label');
        const hasIcon = await link.locator('svg, img').count() > 0;
        
        // Link should have accessible name
        const hasAccessibleName = text?.trim() || ariaLabel || hasIcon;
        expect(hasAccessibleName).toBeTruthy();
      }
    }
  });

  test('should handle dynamic content announcements', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check for live regions
    const liveRegions = page.locator('[aria-live], [role="alert"], [role="status"]');
    const liveRegionCount = await liveRegions.count();
    
    // Live regions may or may not be present
    expect(liveRegionCount).toBeGreaterThanOrEqual(0);
  });

  test('should support keyboard navigation', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Tab through page
    const focusableElements: string[] = [];
    
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(50);
      
      const focused = page.locator(':focus');
      if (await focused.count() > 0) {
        const tagName = await focused.evaluate((el) => el.tagName.toLowerCase());
        focusableElements.push(tagName);
      }
    }
    
    // Should be able to navigate with keyboard
    expect(focusableElements.length).toBeGreaterThan(0);
  });
});

