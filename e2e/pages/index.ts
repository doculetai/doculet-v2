/**
 * Page Object Model Exports
 *
 * Central export point for all page objects.
 * Import from here for cleaner imports in test files.
 */

export { BasePage } from './base.page';
export type {
  A11yCheckOptions,
  A11ySeverity,
  ScreenshotOptions,
  WaitOptions,
} from './base.page';

export { MarketingPage } from './marketing.page';
export { PublicPage } from './public.page';
