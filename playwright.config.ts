import { defineConfig, devices } from '@playwright/test';
import * as path from 'path';

/**
 * Playwright E2E Test Configuration for Doculet Next.js 15 Application
 *
 * Features:
 * - Multi-browser testing (Chromium, Firefox, WebKit)
 * - Mobile viewport testing
 * - Screenshot and video recording on failure
 * - Trace collection for debugging
 * - Parallel test execution
 * - CI-optimized retry configuration
 * - Web server startup for CI environments
 */

// Environment configuration
const isCI = !!process.env.CI;
const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3003';

// Test user roles for authentication fixtures
export const USER_ROLES = ['student', 'sponsor', 'university', 'admin', 'partner'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// Storage state paths for authenticated sessions
export const STORAGE_STATE_DIR = path.join(__dirname, 'e2e/.auth');
export const getStorageStatePath = (role: UserRole): string =>
  path.join(STORAGE_STATE_DIR, `${role}.json`);

export default defineConfig({
  // Test directory configuration
  testDir: './e2e',
  testMatch: '**/*.spec.ts',

  // Timeout configuration
  timeout: 30000,
  expect: {
    timeout: 10000,
  },

  // Parallel execution - reduce parallelism in CI for stability
  fullyParallel: true,
  workers: isCI ? 2 : undefined,

  // Fail the build on CI if test.only is left in the source code
  forbidOnly: isCI,

  // Retry configuration - more retries in CI for flaky test handling
  retries: isCI ? 2 : 0,

  // Reporter configuration
  reporter: isCI
    ? [
        ['list'],
        ['html', { outputFolder: 'playwright-report' }]
      ]
    : [
        ['list'],
        ['html', { open: 'on-failure' }]
      ],

  // Output directories
  outputDir: 'test-results',

  // Global setup for authentication state
  globalSetup: './e2e/global-setup.ts',

  // Shared settings for all projects
  use: {
    // Base URL for all tests
    baseURL,

    // Browser context options
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,

    // Collect trace when retrying the failed test
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',

    // Screenshot on failure
    screenshot: 'only-on-failure',

    // Video recording on failure (retries only in CI)
    video: isCI ? 'on-first-retry' : 'retain-on-failure',

    // Action timeout
    actionTimeout: 15000,

    // Navigation timeout
    navigationTimeout: 30000,

    // Locale and timezone
    locale: 'en-US',
    timezoneId: 'America/New_York',

    // Accept downloads
    acceptDownloads: true,

    // Extra HTTP headers (useful for identifying test traffic)
    extraHTTPHeaders: {
      'x-playwright-test': 'true',
    },
  },

  // Project configuration for different browsers and viewports
  projects: [
    // === Setup Projects ===
    // These run first to establish authenticated sessions
    // Each setup project only authenticates its own role using test tags
    {
      name: 'setup:student',
      testMatch: /auth\.setup\.ts/,
      grep: /@setup:student/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'setup:sponsor',
      testMatch: /auth\.setup\.ts/,
      grep: /@setup:sponsor/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'setup:university',
      testMatch: /auth\.setup\.ts/,
      grep: /@setup:university/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'setup:admin',
      testMatch: /auth\.setup\.ts/,
      grep: /@setup:admin/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    {
      name: 'setup:partner',
      testMatch: /auth\.setup\.ts/,
      grep: /@setup:partner/,
      use: {
        ...devices['Desktop Chrome'],
      },
    },

    // === Desktop Browser Projects ===
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Use authenticated state for tests requiring login
        storageState: getStorageStatePath('student'),
      },
      dependencies: ['setup:student'],
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        storageState: getStorageStatePath('student'),
      },
      dependencies: ['setup:student'],
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        storageState: getStorageStatePath('student'),
      },
      dependencies: ['setup:student'],
    },

    // === Mobile Viewport Projects ===
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 5'],
        storageState: getStorageStatePath('student'),
      },
      dependencies: ['setup:student'],
    },
    {
      name: 'mobile-safari',
      use: {
        ...devices['iPhone 13'],
        storageState: getStorageStatePath('student'),
      },
      dependencies: ['setup:student'],
    },

    // === Tablet Viewport Project ===
    {
      name: 'tablet',
      use: {
        ...devices['iPad Pro 11'],
        storageState: getStorageStatePath('student'),
      },
      dependencies: ['setup:student'],
    },

    // === Role-specific Projects ===
    // These projects use different authenticated sessions
    {
      name: 'student-tests',
      testMatch: '**/student/**/*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        storageState: getStorageStatePath('student'),
      },
      dependencies: ['setup:student'],
    },
    {
      name: 'sponsor-tests',
      testMatch: '**/sponsor/**/*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        storageState: getStorageStatePath('sponsor'),
      },
      dependencies: ['setup:sponsor'],
    },
    {
      name: 'university-tests',
      testMatch: '**/university/**/*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        storageState: getStorageStatePath('university'),
      },
      dependencies: ['setup:university'],
    },
    {
      name: 'admin-tests',
      testMatch: '**/admin/**/*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        storageState: getStorageStatePath('admin'),
      },
      dependencies: ['setup:admin'],
    },
    {
      name: 'partner-tests',
      testMatch: '**/partner/**/*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        storageState: getStorageStatePath('partner'),
      },
      dependencies: ['setup:partner'],
    },

    // === Public Pages Project (No Authentication) ===
    {
      name: 'public',
      testMatch: '**/public/**/*.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        // No storage state - unauthenticated tests
      },
    },
  ],

  // Web server configuration for CI
  webServer: {
    command: isCI ? 'npm run start' : 'PORT=3003 npm run dev',
    url: baseURL,
    reuseExistingServer: true, // Always reuse if server is already running
    timeout: 120000, // 2 minutes
    stdout: 'pipe',
    stderr: 'pipe',
    env: {
      NODE_ENV: isCI ? 'production' : 'development',
    },
  },
});
