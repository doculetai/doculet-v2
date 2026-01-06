import { chromium, FullConfig } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import {
  TEST_USERS,
  USER_ROLES,
  getStorageStatePath,
  STORAGE_STATE_DIR,
  type UserRole,
} from './fixtures/auth.fixture';

/**
 * Global setup for Playwright E2E tests
 *
 * This runs once before all tests and sets up authenticated sessions
 * for each user role. The storage state is saved to files and reused
 * across tests for faster execution.
 */
async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use?.baseURL || 'http://localhost:3000';

  // Ensure storage state directory exists
  fs.mkdirSync(STORAGE_STATE_DIR, { recursive: true });

  // Add .gitignore to prevent committing auth state
  const gitignorePath = path.join(STORAGE_STATE_DIR, '.gitignore');
  if (!fs.existsSync(gitignorePath)) {
    fs.writeFileSync(gitignorePath, '*.json\n');
  }

  // eslint-disable-next-line no-console
  console.log('\n[Global Setup] Setting up authenticated sessions...\n');

  // Skip authentication setup if TEST_SKIP_AUTH is set
  if (process.env.TEST_SKIP_AUTH === 'true') {
    // eslint-disable-next-line no-console
    console.log('[Global Setup] Skipping authentication setup (TEST_SKIP_AUTH=true)\n');
    return;
  }

  // Create authenticated sessions for each role
  for (const role of USER_ROLES) {
    const storagePath = getStorageStatePath(role);

    // Skip if storage state already exists and is valid
    if (shouldReuseStorageState(storagePath)) {
      // eslint-disable-next-line no-console
      console.log(`[Global Setup] Reusing existing session for ${role}`);
      continue;
    }

    // eslint-disable-next-line no-console
    console.log(`[Global Setup] Creating session for ${role}...`);

    try {
      await createAuthenticatedSession(baseURL, role, storagePath);
      // eslint-disable-next-line no-console
      console.log(`[Global Setup] Session created for ${role}`);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(`[Global Setup] Failed to create session for ${role}:`, error);
      // Create empty storage state to prevent test failures
      createEmptyStorageState(storagePath);
    }
  }

  // eslint-disable-next-line no-console
  console.log('\n[Global Setup] Complete\n');
}

/**
 * Check if we should reuse existing storage state
 */
function shouldReuseStorageState(storagePath: string): boolean {
  // Don't reuse in CI for fresh sessions
  if (process.env.CI === 'true') {
    return false;
  }

  // Force new sessions if requested
  if (process.env.TEST_FRESH_AUTH === 'true') {
    return false;
  }

  if (!fs.existsSync(storagePath)) {
    return false;
  }

  try {
    const stat = fs.statSync(storagePath);
    const ageInHours = (Date.now() - stat.mtime.getTime()) / (1000 * 60 * 60);

    // Reuse if less than 24 hours old
    if (ageInHours > 24) {
      return false;
    }

    // Validate storage state content
    const state = JSON.parse(fs.readFileSync(storagePath, 'utf-8'));
    return Array.isArray(state.cookies) && state.cookies.length > 0;
  } catch {
    return false;
  }
}

/**
 * Create an authenticated session for a specific role
 */
async function createAuthenticatedSession(
  baseURL: string,
  role: UserRole,
  storagePath: string
): Promise<void> {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    baseURL,
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();

  try {
    const credentials = TEST_USERS[role];

    // #region agent log
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:122',message:'Starting authentication',data:{role,email:credentials.email,baseURL},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})+'\n');
    // #endregion

    // Navigate to login page
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    // Wait for login form to be visible instead of networkidle
    await page.waitForSelector('input[type="email"], input[name="email"]', { timeout: 10000 });

    // #region agent log
    const initialUrl = page.url();
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:129',message:'Login page loaded',data:{role,url:initialUrl},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})+'\n');
    // #endregion

    // Fill in login form
    // Use specific input selectors to avoid conflicts with buttons
    const emailInput = page.locator('input[type="email"], input[name="email"]').first();
    const passwordInput = page.locator('input[type="password"], input[name="password"]').first();

    await emailInput.fill(credentials.email);
    await passwordInput.fill(credentials.password);

    // #region agent log
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:137',message:'Credentials filled',data:{role,email:credentials.email,hasPassword:!!credentials.password},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})+'\n');
    // #endregion

    // Monitor API calls before clicking
    const apiResponsePromise = page.waitForResponse(
      (response) => response.url().includes('/api/v2/auth/login'),
      { timeout: 15000 }
    ).catch(() => null);

    // Submit the form and wait for navigation
    const submitButton = page.locator('button[type="submit"]').or(
      page.getByRole('button', { name: /^sign in$/i, exact: true })
    ).first();
    
    // #region agent log
    const buttonCount = await submitButton.count();
    const buttonText = await submitButton.textContent().catch(() => '');
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:145',message:'About to click submit',data:{role,buttonCount,buttonText},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})+'\n');
    // #endregion
    
    // Click submit and wait for either navigation or error
    await submitButton.click();
    
    // #region agent log
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:150',message:'Submit button clicked',data:{role},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})+'\n');
    // #endregion
    
    // Wait for API response
    const apiResponse = await apiResponsePromise;
    
    // #region agent log
    if (apiResponse) {
      const status = apiResponse.status();
      const responseBody = await apiResponse.json().catch(() => ({}));
      fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:157',message:'API response received',data:{role,status,success:responseBody.success,error:responseBody.error,errorCode:responseBody.errorCode,hasData:!!responseBody.data,userRole:responseBody.data?.user?.role},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})+'\n');
    } else {
      fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:157',message:'API response NOT received',data:{role},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})+'\n');
    }
    // #endregion
    
    // Wait a moment for any redirect to happen after API response
    await page.waitForTimeout(1000);
    
    // Check current URL
    // #region agent log
    const urlAfterClick = page.url();
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:166',message:'URL after click',data:{role,url:urlAfterClick},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})+'\n');
    // #endregion
    
    // Only check for errors if we're still on the login page AND we got an API response
    // If we've already navigated to the dashboard, skip error checking
    // Also exclude URLs with query params (like /login?email=...) as those are redirects
    const isStillOnLogin = urlAfterClick.includes('/login') && !urlAfterClick.includes('/login?');
    
    if (isStillOnLogin && apiResponse) {
      // Wait a bit more for any error messages to appear (after API response)
      await page.waitForTimeout(500);
      
      // Check for error messages only if still on login page
      // Use more specific selectors to avoid false positives (form validation errors)
      // Only look for actual login error messages, not form validation
      const errorElement = page.locator('[data-testid="error"]').first();
      const hasError = await errorElement.isVisible().catch(() => false);
      
      // #region agent log
      if (hasError) {
        const errorText = await errorElement.textContent().catch(() => '');
        fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:172',message:'Error element found',data:{role,errorText},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})+'\n');
      }
      // #endregion
      
      if (hasError) {
        const errorText = await errorElement.textContent().catch(() => '');
        // Only throw if error text is meaningful and not a form validation error
        const isValidationError = errorText && (
          errorText.toLowerCase().includes('required') ||
          errorText.toLowerCase().includes('valid email') ||
          (errorText.toLowerCase().includes('password') && errorText.toLowerCase().includes('required'))
        );
        
        // Check if API response indicates an error
        const apiHasError = apiResponse && apiResponse.status() >= 400;
        
        if (errorText && errorText.trim() && !isValidationError && !errorText.toLowerCase().includes('sign out') && apiHasError) {
          await page.screenshot({ path: `test-results/login-error-${role}.png`, fullPage: true });
          throw new Error(`Login error displayed: ${errorText.trim()}`);
        }
      }
    }
    
    // Wait for navigation to dashboard
    // #region agent log
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:182',message:'Waiting for URL change',data:{role,currentUrl:page.url()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})+'\n');
    // #endregion
    
    // #region agent log
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:218',message:'Before waitForURL',data:{role,currentUrl:page.url()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})+'\n');
    // #endregion
    
    // Wait for navigation to dashboard (window.location.href causes full page reload)
    // Use multiple strategies to catch the navigation
    try {
      await Promise.race([
        page.waitForURL(/\/(student|sponsor|university|admin|partner)/, {
          timeout: 30000,
        }),
        // Wait for navigation event and then poll for URL change
        page.waitForLoadState('domcontentloaded', { timeout: 10000 }).then(async () => {
          // Poll for URL change after load (window.location.href might take a moment)
          for (let i = 0; i < 20; i++) {
            await page.waitForTimeout(500);
            const url = page.url();
            // #region agent log
            fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:228',message:'Polling for URL change',data:{role,url,iteration:i,expectedPath:`/${role}`},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})+'\n');
            // #endregion
            if (url.includes(`/${role}`) || url.match(/\/(student|sponsor|university|admin|partner)/)) {
              return;
            }
          }
          throw new Error(`URL did not change to dashboard after load. Current: ${page.url()}`);
        }),
      ]);
    } catch (error) {
      // #region agent log
      const errorUrl = page.url();
      fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:240',message:'waitForURL failed',data:{role,errorUrl,errorMessage:error instanceof Error?error.message:String(error)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})+'\n');
      // #endregion
      throw error;
    }
    
    // #region agent log
    const finalUrl = page.url();
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'global-setup.ts:245',message:'After waitForURL - URL changed to dashboard',data:{role,finalUrl,expectedPath:`/${role}`},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})+'\n');
    // #endregion

    // Save storage state
    await context.storageState({ path: storagePath });
  } finally {
    await browser.close();
  }
}

/**
 * Create an empty storage state file for unauthenticated tests
 */
function createEmptyStorageState(storagePath: string): void {
  const emptyState = {
    cookies: [],
    origins: [],
  };
  fs.writeFileSync(storagePath, JSON.stringify(emptyState, null, 2));
}

export default globalSetup;
