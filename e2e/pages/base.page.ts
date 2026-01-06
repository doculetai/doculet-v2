import { Page, Locator, expect, BrowserContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Accessibility violation severity levels
 */
export type A11ySeverity = 'critical' | 'serious' | 'moderate' | 'minor';

/**
 * Accessibility check options
 */
export interface A11yCheckOptions {
  /** Include rules matching these tags (e.g., 'wcag2a', 'wcag2aa') */
  tags?: string[];
  /** Exclude these rules from checking */
  disabledRules?: string[];
  /** Include only these elements */
  include?: string[];
  /** Exclude these elements from checking */
  exclude?: string[];
  /** Minimum severity to report */
  minSeverity?: A11ySeverity;
}

/**
 * Screenshot options
 */
export interface ScreenshotOptions {
  /** Name for the screenshot file */
  name?: string;
  /** Whether to capture full page */
  fullPage?: boolean;
  /** Clip region */
  clip?: { x: number; y: number; width: number; height: number };
  /** Specific element to screenshot */
  element?: Locator;
}

/**
 * Wait options for navigation and elements
 */
export interface WaitOptions {
  /** Timeout in milliseconds */
  timeout?: number;
  /** Wait for network to be idle */
  networkIdle?: boolean;
  /** Wait for specific selector */
  selector?: string;
}

/**
 * Base Page Object Model class
 *
 * Provides common functionality for all page objects:
 * - Navigation helpers
 * - Wait utilities
 * - Screenshot capture
 * - Accessibility testing
 * - Common element interactions
 */
export class BasePage {
  /** The Playwright page instance */
  readonly page: Page;

  /** The browser context */
  readonly context: BrowserContext;

  /** Default timeout for operations */
  protected readonly defaultTimeout: number = 30000;

  constructor(page: Page) {
    this.page = page;
    this.context = page.context();
  }

  // ============================================
  // Navigation Methods
  // ============================================

  /**
   * Navigate to a URL and wait for the page to load
   */
  async goto(path: string, options?: WaitOptions): Promise<void> {
    const timeout = options?.timeout ?? this.defaultTimeout;

    await this.page.goto(path, { timeout });

    if (options?.networkIdle !== false) {
      await this.page.waitForLoadState('networkidle', { timeout });
    }

    if (options?.selector) {
      await this.page.waitForSelector(options.selector, { timeout });
    }
  }

  /**
   * Navigate back in browser history
   */
  async goBack(options?: WaitOptions): Promise<void> {
    const timeout = options?.timeout ?? this.defaultTimeout;
    await this.page.goBack({ timeout });

    if (options?.networkIdle !== false) {
      await this.page.waitForLoadState('networkidle', { timeout });
    }
  }

  /**
   * Navigate forward in browser history
   */
  async goForward(options?: WaitOptions): Promise<void> {
    const timeout = options?.timeout ?? this.defaultTimeout;
    await this.page.goForward({ timeout });

    if (options?.networkIdle !== false) {
      await this.page.waitForLoadState('networkidle', { timeout });
    }
  }

  /**
   * Reload the current page
   */
  async reload(options?: WaitOptions): Promise<void> {
    const timeout = options?.timeout ?? this.defaultTimeout;
    await this.page.reload({ timeout });

    if (options?.networkIdle !== false) {
      await this.page.waitForLoadState('networkidle', { timeout });
    }
  }

  /**
   * Get current URL
   */
  getUrl(): string {
    return this.page.url();
  }

  /**
   * Get current URL path (without base URL)
   */
  getPath(): string {
    const url = new URL(this.page.url());
    return url.pathname + url.search + url.hash;
  }

  /**
   * Verify current URL matches expected pattern
   */
  async expectUrl(urlPattern: string | RegExp): Promise<void> {
    await expect(this.page).toHaveURL(urlPattern);
  }

  /**
   * Wait for URL to change to expected pattern
   */
  async waitForUrl(urlPattern: string | RegExp, timeout?: number): Promise<void> {
    await this.page.waitForURL(urlPattern, {
      timeout: timeout ?? this.defaultTimeout,
    });
  }

  // ============================================
  // Wait Helpers
  // ============================================

  /**
   * Wait for page to be fully loaded
   */
  async waitForPageLoad(options?: WaitOptions): Promise<void> {
    const timeout = options?.timeout ?? this.defaultTimeout;
    await this.page.waitForLoadState('load', { timeout });

    if (options?.networkIdle !== false) {
      await this.page.waitForLoadState('networkidle', { timeout });
    }
  }

  /**
   * Wait for DOM content to be loaded
   */
  async waitForDomContentLoaded(timeout?: number): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded', {
      timeout: timeout ?? this.defaultTimeout,
    });
  }

  /**
   * Wait for network to be idle
   */
  async waitForNetworkIdle(timeout?: number): Promise<void> {
    await this.page.waitForLoadState('networkidle', {
      timeout: timeout ?? this.defaultTimeout,
    });
  }

  /**
   * Wait for a specific selector to appear
   */
  async waitForSelector(
    selector: string,
    options?: { state?: 'attached' | 'visible' | 'hidden'; timeout?: number }
  ): Promise<Locator> {
    const timeout = options?.timeout ?? this.defaultTimeout;
    const state = options?.state ?? 'visible';

    await this.page.waitForSelector(selector, { state, timeout });
    return this.page.locator(selector);
  }

  /**
   * Wait for element to be visible
   */
  async waitForVisible(locator: Locator, timeout?: number): Promise<void> {
    await expect(locator).toBeVisible({
      timeout: timeout ?? this.defaultTimeout,
    });
  }

  /**
   * Wait for element to be hidden
   */
  async waitForHidden(locator: Locator, timeout?: number): Promise<void> {
    await expect(locator).toBeHidden({
      timeout: timeout ?? this.defaultTimeout,
    });
  }

  /**
   * Wait for a specific amount of time (use sparingly)
   */
  async wait(milliseconds: number): Promise<void> {
    await this.page.waitForTimeout(milliseconds);
  }

  /**
   * Wait for a response matching a URL pattern
   */
  async waitForResponse(
    urlPattern: string | RegExp | ((response: import('@playwright/test').Response) => boolean | Promise<boolean>),
    timeout?: number
  ): Promise<import('@playwright/test').Response> {
    return this.page.waitForResponse(urlPattern, {
      timeout: timeout ?? this.defaultTimeout,
    });
  }

  /**
   * Wait for navigation to complete
   */
  async waitForNavigation(timeout?: number): Promise<void> {
    await this.page.waitForNavigation({
      timeout: timeout ?? this.defaultTimeout,
    });
  }

  // ============================================
  // Screenshot Utilities
  // ============================================

  /**
   * Take a screenshot of the current page
   */
  async takeScreenshot(options?: ScreenshotOptions): Promise<Buffer> {
    if (options?.element) {
      return options.element.screenshot({
        path: options.name ? `test-results/screenshots/${options.name}.png` : undefined,
      });
    }

    return this.page.screenshot({
      path: options?.name ? `test-results/screenshots/${options.name}.png` : undefined,
      fullPage: options?.fullPage ?? false,
      clip: options?.clip,
    });
  }

  /**
   * Take a full page screenshot
   */
  async takeFullPageScreenshot(name?: string): Promise<Buffer> {
    return this.takeScreenshot({ name, fullPage: true });
  }

  /**
   * Compare screenshot with baseline (visual regression)
   */
  async expectScreenshotMatch(
    name: string,
    options?: { threshold?: number; maxDiffPixels?: number }
  ): Promise<void> {
    await expect(this.page).toHaveScreenshot(`${name}.png`, {
      threshold: options?.threshold ?? 0.2,
      maxDiffPixels: options?.maxDiffPixels,
    });
  }

  // ============================================
  // Accessibility Helpers
  // ============================================

  /**
   * Run accessibility check on the current page
   */
  async checkAccessibility(options?: A11yCheckOptions): Promise<void> {
    let axeBuilder = new AxeBuilder({ page: this.page });

    // Apply tag filters (e.g., 'wcag2a', 'wcag2aa', 'wcag21aa')
    if (options?.tags && options.tags.length > 0) {
      axeBuilder = axeBuilder.withTags(options.tags);
    }

    // Disable specific rules
    if (options?.disabledRules && options.disabledRules.length > 0) {
      axeBuilder = axeBuilder.disableRules(options.disabledRules);
    }

    // Include specific elements
    if (options?.include && options.include.length > 0) {
      for (const selector of options.include) {
        axeBuilder = axeBuilder.include(selector);
      }
    }

    // Exclude specific elements
    if (options?.exclude && options.exclude.length > 0) {
      for (const selector of options.exclude) {
        axeBuilder = axeBuilder.exclude(selector);
      }
    }

    const results = await axeBuilder.analyze();

    // Filter by severity if specified
    let violations = results.violations;
    if (options?.minSeverity) {
      const severityOrder: A11ySeverity[] = ['minor', 'moderate', 'serious', 'critical'];
      const minIndex = severityOrder.indexOf(options.minSeverity);
      violations = violations.filter((v: import('axe-core').Result) => {
        const vIndex = severityOrder.indexOf(v.impact as A11ySeverity);
        return vIndex >= minIndex;
      });
    }

    // Assert no violations
    expect(violations, `Accessibility violations found:\n${formatA11yViolations(violations)}`).toEqual([]);
  }

  /**
   * Check accessibility with WCAG 2.1 AA standards
   */
  async checkWcag21AA(excludeSelectors?: string[]): Promise<void> {
    await this.checkAccessibility({
      tags: ['wcag2a', 'wcag2aa', 'wcag21aa'],
      exclude: excludeSelectors,
    });
  }

  /**
   * Check accessibility with WCAG 2.0 AA standards (minimum)
   */
  async checkWcag20AA(excludeSelectors?: string[]): Promise<void> {
    await this.checkAccessibility({
      tags: ['wcag2a', 'wcag2aa'],
      exclude: excludeSelectors,
    });
  }

  // ============================================
  // Common Element Interactions
  // ============================================

  /**
   * Click an element by role
   */
  async clickByRole(
    role: Parameters<Page['getByRole']>[0],
    options?: Parameters<Page['getByRole']>[1]
  ): Promise<void> {
    await this.page.getByRole(role, options).click();
  }

  /**
   * Click an element by text
   */
  async clickByText(text: string | RegExp): Promise<void> {
    await this.page.getByText(text).click();
  }

  /**
   * Click an element by test ID
   */
  async clickByTestId(testId: string): Promise<void> {
    await this.page.getByTestId(testId).click();
  }

  /**
   * Fill a form field by label
   */
  async fillByLabel(label: string | RegExp, value: string): Promise<void> {
    await this.page.getByLabel(label).fill(value);
  }

  /**
   * Fill a form field by placeholder
   */
  async fillByPlaceholder(placeholder: string | RegExp, value: string): Promise<void> {
    await this.page.getByPlaceholder(placeholder).fill(value);
  }

  /**
   * Select an option from a dropdown by label
   */
  async selectByLabel(label: string | RegExp, value: string): Promise<void> {
    await this.page.getByLabel(label).selectOption(value);
  }

  /**
   * Check a checkbox by label
   */
  async checkByLabel(label: string | RegExp): Promise<void> {
    await this.page.getByLabel(label).check();
  }

  /**
   * Uncheck a checkbox by label
   */
  async uncheckByLabel(label: string | RegExp): Promise<void> {
    await this.page.getByLabel(label).uncheck();
  }

  // ============================================
  // Common Assertions
  // ============================================

  /**
   * Assert page title
   */
  async expectTitle(title: string | RegExp): Promise<void> {
    await expect(this.page).toHaveTitle(title);
  }

  /**
   * Assert element is visible
   */
  async expectVisible(locator: Locator): Promise<void> {
    await expect(locator).toBeVisible();
  }

  /**
   * Assert element is not visible
   */
  async expectNotVisible(locator: Locator): Promise<void> {
    await expect(locator).not.toBeVisible();
  }

  /**
   * Assert element contains text
   */
  async expectText(locator: Locator, text: string | RegExp): Promise<void> {
    await expect(locator).toContainText(text);
  }

  /**
   * Assert element has exact text
   */
  async expectExactText(locator: Locator, text: string): Promise<void> {
    await expect(locator).toHaveText(text);
  }

  /**
   * Assert element has attribute value
   */
  async expectAttribute(locator: Locator, name: string, value: string | RegExp): Promise<void> {
    await expect(locator).toHaveAttribute(name, value);
  }

  /**
   * Assert element is enabled
   */
  async expectEnabled(locator: Locator): Promise<void> {
    await expect(locator).toBeEnabled();
  }

  /**
   * Assert element is disabled
   */
  async expectDisabled(locator: Locator): Promise<void> {
    await expect(locator).toBeDisabled();
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Get page title
   */
  async getTitle(): Promise<string> {
    return this.page.title();
  }

  /**
   * Scroll to element
   */
  async scrollTo(locator: Locator): Promise<void> {
    await locator.scrollIntoViewIfNeeded();
  }

  /**
   * Scroll to top of page
   */
  async scrollToTop(): Promise<void> {
    await this.page.evaluate(() => window.scrollTo(0, 0));
  }

  /**
   * Scroll to bottom of page
   */
  async scrollToBottom(): Promise<void> {
    await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  }

  /**
   * Get count of matching elements
   */
  async getElementCount(locator: Locator): Promise<number> {
    return locator.count();
  }

  /**
   * Check if element exists in DOM
   */
  async elementExists(locator: Locator): Promise<boolean> {
    return (await locator.count()) > 0;
  }

  /**
   * Press keyboard key
   */
  async pressKey(key: string): Promise<void> {
    await this.page.keyboard.press(key);
  }

  /**
   * Close any open dialogs
   */
  async closeDialog(): Promise<void> {
    await this.pressKey('Escape');
  }

  /**
   * Accept browser dialog
   */
  async acceptDialog(handler?: (dialog: import('@playwright/test').Dialog) => Promise<void>): Promise<void> {
    this.page.once('dialog', async (dialog) => {
      if (handler) {
        await handler(dialog);
      } else {
        await dialog.accept();
      }
    });
  }

  /**
   * Dismiss browser dialog
   */
  async dismissDialog(): Promise<void> {
    this.page.once('dialog', async (dialog) => {
      await dialog.dismiss();
    });
  }
}

/**
 * Format accessibility violations for readable output
 */
function formatA11yViolations(
  violations: import('axe-core').Result[]
): string {
  if (violations.length === 0) return 'No violations found';

  return violations
    .map((violation) => {
      const nodes = violation.nodes
        .map((node) => `    - ${node.html}\n      Target: ${node.target.join(', ')}`)
        .join('\n');

      return `[${violation.impact?.toUpperCase()}] ${violation.id}: ${violation.description}
  Help: ${violation.helpUrl}
  Affected elements:
${nodes}`;
    })
    .join('\n\n');
}

export { expect };
