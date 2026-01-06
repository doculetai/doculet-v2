import { test as setup, expect } from '@playwright/test';
import * as fs from 'fs';
import {
  TEST_USERS,
  getStorageStatePath,
  type UserRole,
} from './fixtures/auth.fixture';

/**
 * Authentication Setup Tests
 *
 * These tests create authenticated sessions for each user role.
 * They run as setup projects before the main test suites and
 * save the authentication state to files for reuse.
 */

async function authenticateUser(
  page: import('@playwright/test').Page,
  context: import('@playwright/test').BrowserContext,
  role: UserRole
): Promise<void> {
  const credentials = TEST_USERS[role];
  const storagePath = getStorageStatePath(role);

  // Navigate to login page - use full URL to avoid baseURL issues
  const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
  const loginURL = `${baseURL}/login`;
  
  // #region agent log
  try {
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:28',message:'About to navigate to login',data:{role,loginURL,currentUrl:page.url()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'START'})+'\n');
  } catch (_e) {
    // Ignore
  }
  // #endregion
  
  try {
    await page.goto(loginURL, { waitUntil: 'domcontentloaded', timeout: 30000 });
  } catch (navError) {
    // #region agent log
    try {
      const currentUrl = page.url();
      fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:35',message:'Navigation failed',data:{role,loginURL,currentUrl,error:navError instanceof Error?navError.message:String(navError)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'START'})+'\n');
    } catch (_e) {
      // Ignore
    }
    // #endregion
    throw navError;
  }
  await page.waitForSelector('input[type="email"], input[name="email"]', { timeout: 10000 });

  // Fill in credentials - use fill() with proper event triggering for React Hook Form
  // Get specific input elements
  const emailInput = page.locator('input[type="email"]').first();
  const passwordInput = page.locator('input[type="password"]').first();
  
  // Wait for inputs to be ready
  await emailInput.waitFor({ state: 'visible', timeout: 5000 });
  await passwordInput.waitFor({ state: 'visible', timeout: 5000 });
  
  // #region agent log
  fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:37',message:'Before filling form',data:{role,email:credentials.email},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
  // #endregion

  // Clear and fill email using Playwright's fill() method
  await emailInput.clear();
  await emailInput.fill(credentials.email);
  // Trigger React Hook Form events
  await emailInput.dispatchEvent('input');
  await emailInput.dispatchEvent('change');
  await emailInput.blur();
  
  // #region agent log
  const emailValueAfterFill = await emailInput.inputValue();
  fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:48',message:'After filling email',data:{role,emailValue:emailValueAfterFill,expectedEmail:credentials.email,matches:emailValueAfterFill===credentials.email},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
  // #endregion
  
  // Wait a moment for React Hook Form to process
  await page.waitForTimeout(200);
  
  // Clear and fill password using Playwright's fill() method
  await passwordInput.clear();
  await passwordInput.fill(credentials.password);
  // Trigger React Hook Form events
  await passwordInput.dispatchEvent('input');
  await passwordInput.dispatchEvent('change');
  await passwordInput.blur();
  
  // #region agent log
  const passwordValueAfterFill = await passwordInput.inputValue();
  fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:61',message:'After filling password',data:{role,passwordFilled:!!passwordValueAfterFill,passwordLength:passwordValueAfterFill?.length||0},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
  // #endregion
  
  // Wait for React Hook Form to process the events
  await page.waitForTimeout(300);
  
  // Verify form fields are actually filled before submitting
  const emailValue = await emailInput.inputValue();
  const passwordValue = await passwordInput.inputValue();
  
  // #region agent log
  fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:72',message:'Final form validation',data:{role,emailValue,expectedEmail:credentials.email,emailMatches:emailValue===credentials.email,passwordFilled:!!passwordValue,passwordLength:passwordValue?.length||0},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
  // #endregion
  
  if (emailValue !== credentials.email) {
    await page.screenshot({ path: `test-results/form-fill-error-${role}.png`, fullPage: true });
    throw new Error(`Email field not filled correctly. Expected: ${credentials.email}, Got: ${emailValue}`);
  }
  
  if (!passwordValue || passwordValue.length === 0) {
    await page.screenshot({ path: `test-results/form-fill-error-${role}.png`, fullPage: true });
    throw new Error(`Password field is empty`);
  }

  // Submit form and wait for API response
  const submitButton = page.locator('button[type="submit"]').or(
    page.getByRole('button', { name: /^sign in$/i, exact: true })
  ).first();
  
  // Ensure button is enabled before clicking
  await expect(submitButton).toBeEnabled({ timeout: 5000 });

  // #region agent log
  await page.evaluate((data) => {
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'auth.setup.ts:67',message:'Before waitForResponse setup',data:data,timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
  }, { role, email: credentials.email });
  // #endregion

  // Monitor all network requests to see what's happening
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('auth') || url.includes('login')) {
      // #region agent log
      page.evaluate((data) => {
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'auth.setup.ts:75',message:'Network request detected',data:data,timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      }, { role, method: request.method(), url, isLoginAPI: url.includes('/api/v2/auth/login') }).catch(() => {});
      // #endregion
    }
  });

  page.on('response', (response) => {
    const url = response.url();
    if (url.includes('auth') || url.includes('login')) {
      // #region agent log
      page.evaluate((data) => {
        fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'auth.setup.ts:85',message:'Network response detected',data:data,timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
      }, { role, status: response.status(), url, isLoginAPI: url.includes('/api/v2/auth/login') }).catch(() => {});
      // #endregion
    }
  });

  // Set up response listener and click in Promise.all to avoid race conditions
  const clickStartTime = Date.now();
  
  // #region agent log
  await page.evaluate((data) => {
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'auth.setup.ts:108',message:'About to set up response listener and click',data:data,timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
  }, { role });
  // #endregion

  // Use Promise.all to ensure response listener is active before clicking
  const [response] = await Promise.all([
    page.waitForResponse(
      (response) => {
        const matches = response.url().includes('/api/v2/auth/login');
        // #region agent log
        if (matches) {
          fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:115',message:'waitForResponse matched',data:{role,url:response.url(),status:response.status()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})+'\n');
        }
        // #endregion
        return matches;
      },
      { timeout: 30000 }
    ).catch(async (error) => {
      // #region agent log
      let currentUrl = 'unknown';
      try {
        currentUrl = page.url();
      } catch (_e) {
        // Ignore
      }
      fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:176',message:'waitForResponse timeout/error',data:{role,error:error instanceof Error?error.message:String(error),elapsed:Date.now()-clickStartTime,currentUrl},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})+'\n');
      // #endregion
      throw error;
    }),
    submitButton.click().then(() => {
      // #region agent log
      fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:131',message:'Submit button clicked',data:{role,elapsed:Date.now()-clickStartTime},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})+'\n');
      // #endregion
    }),
  ]);
  
  // Response is guaranteed from Promise.all (will throw if timeout)
  // #region agent log
  const responseStatus = response.status();
  fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:155',message:'API response received',data:{role,status:responseStatus,url:response.url()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'F'})+'\n');
  // #endregion

  // Check API response - read body only once
  const responseData = await response.json().catch(() => ({}));
  
  // #region agent log
  fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:162',message:'Response data parsed',data:{role,status:response.status(),success:responseData.success,hasError:!!responseData.error,userRole:responseData.data?.user?.role},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'F'})+'\n');
  // #endregion

  if (response.status() !== 200) {
    // #region agent log
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:169',message:'API response error',data:{role,status:response.status(),errorData:responseData},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'G'})+'\n');
    // #endregion
    await page.screenshot({ path: `test-results/login-error-${role}.png`, fullPage: true });
    throw new Error(`Login API failed: status ${response.status()}, ${JSON.stringify(responseData)}`);
  }

  if (!responseData.success) {
    await page.screenshot({ path: `test-results/login-error-${role}.png`, fullPage: true });
    throw new Error(`Login failed: ${responseData.error || 'Unknown error'}`);
  }

  // Wait for navigation to dashboard (window.location.href causes full page reload)
  // Give time for setTimeout(100ms) delay in LoginPageClient
  await page.waitForTimeout(500);
  
  // Wait for navigation - use flexible approach for window.location.href redirects
  try {
    await page.waitForURL(/\/(student|sponsor|university|admin|partner)/, {
      timeout: 30000,
      waitUntil: 'load',
    });
  } catch (error) {
    // Fallback: poll for URL change (for window.location.href redirects that don't trigger navigation events)
    // #region agent log
    const currentUrlForLog = await page.url();
    fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:182',message:'waitForURL failed, trying polling fallback',data:{role,currentUrl:currentUrlForLog,error:error instanceof Error?error.message:String(error)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
    // #endregion
    
    let urlChanged = false;
    for (let i = 0; i < 60; i++) {
      await page.waitForTimeout(500);
      const currentUrl = page.url();
      // #region agent log
      if (i % 10 === 0) {
        fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:190',message:'Polling for URL change',data:{role,currentUrl,iteration:i,expectedPath:`/${role}`},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
      }
      // #endregion
      
      if (currentUrl.includes(`/${role}`) || currentUrl.match(/\/(student|sponsor|university|admin|partner)/)) {
        urlChanged = true;
        // #region agent log
        fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:197',message:'URL changed via polling',data:{role,finalUrl:currentUrl,iteration:i},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
        // #endregion
        break;
      }
    }
    
    if (!urlChanged) {
      const currentUrl = await page.url();
      await page.screenshot({ path: `test-results/login-error-${role}.png`, fullPage: true });
      // #region agent log
      fs.appendFileSync('/Users/goldmay/projects/doculet-v2/.cursor/debug.log', JSON.stringify({location:'auth.setup.ts:205',message:'Navigation timeout after polling',data:{role,currentUrl,expectedPath:`/${role}`},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H'})+'\n');
      // #endregion
      throw new Error(`Navigation timeout. Expected dashboard for ${role}, but still on: ${currentUrl}`);
    }
  }

  // Verify we're on the correct dashboard (allow query params)
  const currentUrl = page.url();
  if (!currentUrl.includes(`/${role}`)) {
    await page.screenshot({ path: `test-results/login-error-${role}.png`, fullPage: true });
    throw new Error(`Not on ${role} dashboard. Current URL: ${currentUrl}`);
  }

  // Save authentication state
  await context.storageState({ path: storagePath });
}

setup.describe('Student Authentication', () => {
  setup('authenticate student user', async ({ page, context }) => {
    await authenticateUser(page, context, 'student');
  });
});

setup.describe('Sponsor Authentication', () => {
  setup('authenticate sponsor user', async ({ page, context }) => {
    await authenticateUser(page, context, 'sponsor');
  });
});

setup.describe('University Authentication', () => {
  setup('authenticate university user', async ({ page, context }) => {
    await authenticateUser(page, context, 'university');
  });
});

setup.describe('Admin Authentication', () => {
  setup('authenticate admin user', async ({ page, context }) => {
    await authenticateUser(page, context, 'admin');
  });
});

// Partner skipped - role not supported in database constraint
setup.describe.skip('Partner Authentication', () => {
  setup('authenticate partner user', async ({ page, context }) => {
    await authenticateUser(page, context, 'partner');
  });
});
