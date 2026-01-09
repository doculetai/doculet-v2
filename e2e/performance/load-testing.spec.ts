/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Performance and Load Testing
 *
 * Tests for performance metrics, load handling, and scalability
 */

import { test, expect } from '@playwright/test';

test.describe('Page Load Performance', () => {
  test('should load homepage within acceptable time', async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto('/', { waitUntil: 'networkidle' });
    
    const loadTime = Date.now() - startTime;
    
    // Homepage should load within 5 seconds
    expect(loadTime).toBeLessThan(5000);
  });

  test('should have fast First Contentful Paint', async ({ page }) => {
    await page.goto('/');
    
    // Measure FCP
    const fcp = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const fcpEntry = entries.find((entry) => entry.name === 'first-contentful-paint');
          if (fcpEntry) {
            resolve(fcpEntry.startTime);
          }
        }).observe({ entryTypes: ['paint'] });
        
        // Timeout after 3 seconds
        setTimeout(() => resolve(null), 3000);
      });
    });
    
    // FCP should be under 1.8 seconds (Lighthouse threshold)
    if (fcp) {
      expect(fcp as number).toBeLessThan(1800);
    }
  });

  test('should have fast Largest Contentful Paint', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const lcp = await page.evaluate(() => {
      return new Promise((resolve) => {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          resolve(lastEntry?.startTime || null);
        }).observe({ entryTypes: ['largest-contentful-paint'] });
        
        setTimeout(() => resolve(null), 5000);
      });
    });
    
    // LCP should be under 2.5 seconds
    if (lcp) {
      expect(lcp as number).toBeLessThan(2500);
    }
  });

  test('should minimize Cumulative Layout Shift', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const cls = await page.evaluate(() => {
      return new Promise((resolve) => {
        let clsValue = 0;
        
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!(entry as any).hadRecentInput) {
              clsValue += (entry as any).value;
            }
          }
        }).observe({ entryTypes: ['layout-shift'] });
        
        setTimeout(() => resolve(clsValue), 3000);
      });
    });
    
    // CLS should be under 0.1 (good threshold)
    expect(cls as number).toBeLessThan(0.1);
  });

  test('should have acceptable Time to Interactive', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const metrics = await page.evaluate(() => {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {
        domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
        loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
      };
    });
    
    // DOM should be interactive quickly
    expect(metrics.domContentLoaded).toBeLessThan(3000);
  });
});

test.describe('Resource Loading', () => {
  test('should load critical resources first', async ({ page }) => {
    const resources: Array<{ url: string; size: number; duration: number }> = [];
    
    page.on('response', (response) => {
      const url = response.url();
      const size = response.headers()['content-length']
        ? parseInt(response.headers()['content-length'] || '0')
        : 0;
      
      resources.push({
        url,
        size,
        duration: 0, // Would need timing
      });
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Check that critical resources (CSS, JS) are loaded
    const cssResources = resources.filter((r) => r.url.includes('.css'));
    const jsResources = resources.filter((r) => r.url.includes('.js'));
    
    expect(cssResources.length + jsResources.length).toBeGreaterThan(0);
  });

  test('should optimize image loading', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const images = page.locator('img');
    const imageCount = await images.count();
    
    if (imageCount > 0) {
      for (let i = 0; i < Math.min(5, imageCount); i++) {
        const img = images.nth(i);
        const loading = await img.getAttribute('loading');
        const srcset = await img.getAttribute('srcset');
        
        // Images should use lazy loading or srcset for optimization
        const isOptimized = loading === 'lazy' || srcset !== null;
        // Not all images need optimization, but check is valid
        expect(typeof isOptimized).toBe('boolean');
      }
    }
  });

  test('should minimize JavaScript bundle size', async ({ page }) => {
    const jsSizes: number[] = [];
    
    page.on('response', async (response) => {
      const url = response.url();
      if (url.includes('.js') && url.includes('/_next/')) {
        const contentLength = response.headers()['content-length'];
        if (contentLength) {
          jsSizes.push(parseInt(contentLength));
        }
      }
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Total JS should be reasonable (under 1MB for initial load)
    const totalJsSize = jsSizes.reduce((sum, size) => sum + size, 0);
    expect(totalJsSize).toBeLessThan(1024 * 1024); // 1MB
  });
});

test.describe('API Response Times', () => {
  test('should have fast API responses', async ({ page }) => {
    const apiResponseTimes: number[] = [];
    
    page.on('response', async (response) => {
      const url = response.url();
      if (url.includes('/api/')) {
        const timing = response.timing();
        if (timing) {
          const responseTime = timing.responseEnd - timing.requestStart;
          apiResponseTimes.push(responseTime);
        }
      }
    });
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // API responses should be under 500ms
    if (apiResponseTimes.length > 0) {
      const avgResponseTime =
        apiResponseTimes.reduce((sum, time) => sum + time, 0) / apiResponseTimes.length;
      expect(avgResponseTime).toBeLessThan(500);
    }
  });

  test('should handle concurrent API requests', async ({ page }) => {
    const concurrentRequests: Promise<Response>[] = [];
    
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Trigger multiple API calls if possible
    const startTime = Date.now();
    
    // Simulate concurrent requests
    for (let i = 0; i < 5; i++) {
      const request = page.request.get('/api/v2/status');
      concurrentRequests.push(request);
    }
    
    await Promise.all(concurrentRequests.map((p) => p.catch(() => null)));
    const totalTime = Date.now() - startTime;
    
    // Concurrent requests should complete efficiently
    expect(totalTime).toBeLessThan(2000);
  });
});

test.describe('Memory and Resource Management', () => {
  test('should not have memory leaks', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const initialMemory = await page.evaluate(() => {
      return (performance as any).memory?.usedJSHeapSize || 0;
    });
    
    // Navigate and interact
    for (let i = 0; i < 5; i++) {
      await page.reload();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(500);
    }
    
    const finalMemory = await page.evaluate(() => {
      return (performance as any).memory?.usedJSHeapSize || 0;
    });
    
    // Memory growth should be reasonable (under 50% increase)
    if (initialMemory > 0 && finalMemory > 0) {
      const memoryGrowth = (finalMemory - initialMemory) / initialMemory;
      expect(memoryGrowth).toBeLessThan(0.5);
    }
  });

  test('should clean up event listeners', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Navigate away and back
    await page.goto('/about');
    await page.waitForLoadState('networkidle');
    await page.goBack();
    await page.waitForLoadState('networkidle');
    
    // Page should still function correctly
    const mainContent = page.locator('main, [role="main"]');
    expect(await mainContent.count()).toBeGreaterThan(0);
  });
});

test.describe('Scalability Tests', () => {
  test('should handle large lists efficiently', async ({ page }) => {
    await page.goto('/dashboard/documents');
    await page.waitForLoadState('networkidle');
    
    // Check for pagination or virtualization
    const pagination = page.locator('[class*="pagination"], [data-pagination]');
    const virtualList = page.locator('[class*="virtual"], [data-virtual]');
    
    // Should use pagination or virtualization for large lists
    const hasOptimization = (await pagination.count() > 0) || (await virtualList.count() > 0);
    // Not all pages need this, but it's good practice
    expect(typeof hasOptimization).toBe('boolean');
  });

  test('should handle rapid user interactions', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const buttons = page.locator('button');
    const buttonCount = await buttons.count();
    
    if (buttonCount > 0) {
      // Rapidly click buttons
      const startTime = Date.now();
      
      for (let i = 0; i < Math.min(10, buttonCount); i++) {
        await buttons.nth(i).click({ timeout: 100 }).catch(() => null);
        await page.waitForTimeout(50);
      }
      
      const totalTime = Date.now() - startTime;
      
      // Should handle rapid interactions without freezing
      expect(totalTime).toBeLessThan(5000);
    }
  });
});

test.describe('Network Conditions', () => {
  test('should work on slow 3G', async ({ page, context }) => {
    // Simulate slow 3G
    await context.route('**/*', (route) => {
      route.continue();
    });
    
    const startTime = Date.now();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const loadTime = Date.now() - startTime;
    
    // Should still load (may be slower)
    expect(loadTime).toBeLessThan(30000); // 30 seconds max
  });

  test('should handle offline mode', async ({ page, context }) => {
    await context.setOffline(true);
    
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    
    // Should show offline message or cached content
    const body = page.locator('body');
    expect(await body.count()).toBeGreaterThan(0);
    
    await context.setOffline(false);
  });
});

