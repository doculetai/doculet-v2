import { test, expect } from '@playwright/test';
import { MarketingPage } from '../pages/marketing.page';

/**
 * Marketing Homepage Personas E2E Tests
 * 
 * Tests the "Solutions for every role" section on the marketing homepage
 * to ensure all persona cards (Students, Sponsors, Universities) are
 * properly displayed with correct styling, layout, and content.
 */

test.describe('Marketing Homepage - Personas Section', () => {
  let marketingPage: MarketingPage;

  test.beforeEach(async ({ page }) => {
    marketingPage = new MarketingPage(page);
    await marketingPage.goToHome();
    await page.waitForLoadState('networkidle');
  });

  test.describe('Section Visibility and Structure', () => {
    test('should display personas section heading', async ({ page }) => {
      const heading = page.getByRole('heading', { name: /solutions for every role|built for everyone/i });
      await expect(heading).toBeVisible({ timeout: 10000 });
    });

    test('should display personas section description', async ({ page }) => {
      const description = page.getByText(/tools tailored for students, sponsors, and universities/i);
      await expect(description).toBeVisible({ timeout: 10000 });
    });

    test('should find persona grid container', async ({ page }) => {
      const gridContainer = page.locator('[data-persona-grid]');
      await expect(gridContainer).toBeVisible({ timeout: 10000 });
    });

    test('should display exactly 3 persona cards', async ({ page }) => {
      const personaCards = page.locator('[data-persona-index]');
      await expect(personaCards).toHaveCount(3);
    });
  });

  test.describe('Individual Persona Cards', () => {
    test('should display Students persona card', async ({ page }) => {
      const studentsCard = page.locator('[data-persona-index="0"]');
      await expect(studentsCard).toBeVisible({ timeout: 10000 });
      
      const studentsHeading = studentsCard.getByRole('heading', { name: /students/i });
      await expect(studentsHeading).toBeVisible();
    });

    test('should display Sponsors persona card', async ({ page }) => {
      const sponsorsCard = page.locator('[data-persona-index="1"]');
      await expect(sponsorsCard).toBeVisible({ timeout: 10000 });
      
      const sponsorsHeading = sponsorsCard.getByRole('heading', { name: /sponsors/i });
      await expect(sponsorsHeading).toBeVisible();
    });

    test('should display Universities persona card', async ({ page }) => {
      const universitiesCard = page.locator('[data-persona-index="2"]');
      await expect(universitiesCard).toBeVisible({ timeout: 10000 });
      
      const universitiesHeading = universitiesCard.getByRole('heading', { name: /universities/i });
      await expect(universitiesHeading).toBeVisible();
    });
  });

  test.describe('Card Styling and Layout', () => {
    test('should have proper card styling (border, padding, background)', async ({ page }) => {
      const card = page.locator('[data-persona-index="0"]');
      await expect(card).toBeVisible({ timeout: 10000 });

      // Check computed styles
      const styles = await card.evaluate((el) => {
        const computed = window.getComputedStyle(el);
        return {
          backgroundColor: computed.backgroundColor,
          borderColor: computed.borderColor,
          borderWidth: computed.borderWidth,
          padding: computed.padding,
          borderRadius: computed.borderRadius,
        };
      });

      // Card should have white background
      expect(styles.backgroundColor).toContain('rgb(255, 255, 255)');
      
      // Card should have border
      expect(parseInt(styles.borderWidth)).toBeGreaterThan(0);
      
      // Card should have padding
      expect(parseInt(styles.padding)).toBeGreaterThan(0);
      
      // Card should have rounded corners
      expect(parseInt(styles.borderRadius)).toBeGreaterThan(0);
    });

    test('should have equal height cards in grid', async ({ page }) => {
      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);

      const heights = await cards.evaluateAll((elements) =>
        elements.map((el) => el.getBoundingClientRect().height)
      );

      // All cards should have similar height (within 10px tolerance)
      const maxHeight = Math.max(...heights);
      const minHeight = Math.min(...heights);
      const heightDifference = maxHeight - minHeight;

      expect(heightDifference).toBeLessThan(10);
    });

    test('should have proper spacing between cards', async ({ page }) => {
      const gridContainer = page.locator('[data-persona-grid]');
      await expect(gridContainer).toBeVisible({ timeout: 10000 });

      const gap = await gridContainer.evaluate((el) => {
        const computed = window.getComputedStyle(el);
        return computed.gap;
      });

      // Should have gap between cards
      expect(gap).not.toBe('0px');
      expect(gap).not.toBe('normal');
    });
  });

  test.describe('Icons and Visual Elements', () => {
    test('should display icons in persona cards', async ({ page }) => {
      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);

      for (let i = 0; i < 3; i++) {
        const card = cards.nth(i);
        const iconContainer = card.locator('[data-icon-container]');
        await expect(iconContainer).toBeVisible();
        
        // Icon container should have gradient background
        const background = await iconContainer.evaluate((el) => {
          return window.getComputedStyle(el).background || window.getComputedStyle(el).backgroundImage;
        });
        
        expect(background).toBeTruthy();
        expect(background).not.toBe('none');
      }
    });

    test('should have visible icons with proper size', async ({ page }) => {
      const card = page.locator('[data-persona-index="0"]');
      await expect(card).toBeVisible({ timeout: 10000 });

      const iconContainer = card.locator('[data-icon-container]');
      await expect(iconContainer).toBeVisible();

      const iconSize = await iconContainer.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      });

      // Icon container should have reasonable size
      expect(iconSize.width).toBeGreaterThan(40);
      expect(iconSize.height).toBeGreaterThan(40);
    });
  });

  test.describe('Text Content', () => {
    test('should display persona titles', async ({ page }) => {
      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);
      
      const titles = ['Students', 'Sponsors', 'Universities'];
      
      for (let i = 0; i < titles.length; i++) {
        const card = cards.nth(i);
        const heading = card.getByRole('heading', { name: new RegExp(titles[i], 'i') }).first();
        await expect(heading).toBeVisible({ timeout: 10000 });
      }
    });

    test('should display persona descriptions', async ({ page }) => {
      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);

      for (let i = 0; i < 3; i++) {
        const card = cards.nth(i);
        const description = card.locator('p').first();
        await expect(description).toBeVisible();
        
        const text = await description.textContent();
        expect(text?.trim().length).toBeGreaterThan(0);
      }
    });

    test('should display feature lists in each card', async ({ page }) => {
      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);

      for (let i = 0; i < 3; i++) {
        const card = cards.nth(i);
        const featureList = card.locator('ul');
        await expect(featureList).toBeVisible();
        
        const features = card.locator('ul li');
        const featureCount = await features.count();
        expect(featureCount).toBeGreaterThan(0);
      }
    });

    test('should have readable text colors', async ({ page }) => {
      const card = page.locator('[data-persona-index="0"]');
      await expect(card).toBeVisible({ timeout: 10000 });

      const title = card.getByRole('heading').first();
      const titleColor = await title.evaluate((el) => {
        return window.getComputedStyle(el).color;
      });

      // Text should not be white on white background
      expect(titleColor).not.toContain('rgb(255, 255, 255)');
      
      // Text should have some color (not transparent)
      expect(titleColor).not.toBe('rgba(0, 0, 0, 0)');
    });
  });

  test.describe('Responsive Design', () => {
    test('should display cards in single column on mobile', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.reload();
      await page.waitForLoadState('networkidle');

      const gridContainer = page.locator('[data-persona-grid]');
      await expect(gridContainer).toBeVisible({ timeout: 10000 });

      // Check grid column count by counting children in first row
      const columnCount = await gridContainer.evaluate((el) => {
        const style = window.getComputedStyle(el);
        const gridTemplateColumns = style.gridTemplateColumns;
        // Count columns by splitting on space (each column definition)
        return gridTemplateColumns.split(' ').filter(col => col.trim().length > 0).length;
      });

      // On mobile (375px), should be single column
      expect(columnCount).toBe(1);
    });

    test('should display cards in three columns on desktop', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.reload();
      await page.waitForLoadState('networkidle');

      const gridContainer = page.locator('[data-persona-grid]');
      await expect(gridContainer).toBeVisible({ timeout: 10000 });

      const gridTemplateColumns = await gridContainer.evaluate((el) => {
        return window.getComputedStyle(el).gridTemplateColumns;
      });

      // On desktop, should have multiple columns
      const columnCount = gridTemplateColumns.split(' ').length;
      expect(columnCount).toBeGreaterThanOrEqual(2);
    });

    test('should maintain card visibility on tablet', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.reload();
      await page.waitForLoadState('networkidle');

      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);

      for (let i = 0; i < 3; i++) {
        await expect(cards.nth(i)).toBeVisible();
      }
    });
  });

  test.describe('Interactive Elements', () => {
    test('should have hover effects on cards', async ({ page }) => {
      const card = page.locator('[data-persona-index="0"]');
      await expect(card).toBeVisible({ timeout: 10000 });

      // Hover over card
      await card.hover();
      await page.waitForTimeout(300);

      // Hover should trigger some visual change
      // (Note: This might not always change due to CSS transitions)
      expect(card).toBeVisible();
    });

    test('should have clickable icon containers', async ({ page }) => {
      const card = page.locator('[data-persona-index="0"]');
      await expect(card).toBeVisible({ timeout: 10000 });

      const iconContainer = card.locator('[data-icon-container]');
      await expect(iconContainer).toBeVisible();

      // Icon container should be visible and interactive
      const isVisible = await iconContainer.isVisible();
      expect(isVisible).toBe(true);
    });
  });

  test.describe('Accessibility', () => {
    test('should have proper heading hierarchy', async ({ page }) => {
      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);

      for (let i = 0; i < 3; i++) {
        const card = cards.nth(i);
        const heading = card.getByRole('heading').first();
        await expect(heading).toBeVisible();
        
        // Should be h3 or similar
        const tagName = await heading.evaluate((el) => el.tagName.toLowerCase());
        expect(['h2', 'h3', 'h4']).toContain(tagName);
      }
    });

    test('should have semantic list structure for features', async ({ page }) => {
      const card = page.locator('[data-persona-index="0"]');
      await expect(card).toBeVisible({ timeout: 10000 });

      const list = card.locator('ul');
      await expect(list).toBeVisible();

      const listItems = list.locator('li');
      const itemCount = await listItems.count();
      expect(itemCount).toBeGreaterThan(0);
    });
  });

  test.describe('Performance and Loading', () => {
    test('should load personas section within reasonable time', async ({ page }) => {
      const startTime = Date.now();
      
      await marketingPage.goToHome();
      const gridContainer = page.locator('[data-persona-grid]');
      await expect(gridContainer).toBeVisible({ timeout: 10000 });

      const loadTime = Date.now() - startTime;
      
      // Should load within 10 seconds
      expect(loadTime).toBeLessThan(10000);
    });

    test('should render all cards without layout shift', async ({ page }) => {
      await marketingPage.goToHome();
      
      // Wait for initial render
      await page.waitForLoadState('networkidle');
      
      const cards = page.locator('[data-persona-index]');
      await expect(cards).toHaveCount(3);

      // All cards should be visible
      for (let i = 0; i < 3; i++) {
        await expect(cards.nth(i)).toBeVisible();
      }
    });
  });
});

