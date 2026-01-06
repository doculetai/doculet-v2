import { test as base, expect, Page, BrowserContext } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * User roles supported by the application
 */
export const USER_ROLES = ['student', 'sponsor', 'university', 'admin', 'partner'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * Test user credentials interface
 */
export interface TestUserCredentials {
  email: string;
  password: string;
  role: UserRole;
  name: string;
}

/**
 * Test user credentials for each role
 * In production, these should be loaded from environment variables or a secure vault
 */
export const TEST_USERS: Record<UserRole, TestUserCredentials> = {
  student: {
    email: process.env.TEST_STUDENT_EMAIL || 'test.student@doculet.dev',
    password: process.env.TEST_STUDENT_PASSWORD || 'TestPassword123!',
    role: 'student',
    name: 'Test Student',
  },
  sponsor: {
    email: process.env.TEST_SPONSOR_EMAIL || 'test.sponsor@doculet.dev',
    password: process.env.TEST_SPONSOR_PASSWORD || 'TestPassword123!',
    role: 'sponsor',
    name: 'Test Sponsor',
  },
  university: {
    email: process.env.TEST_UNIVERSITY_EMAIL || 'test.university@doculet.dev',
    password: process.env.TEST_UNIVERSITY_PASSWORD || 'TestPassword123!',
    role: 'university',
    name: 'Test University Admin',
  },
  admin: {
    email: process.env.TEST_ADMIN_EMAIL || 'test.admin@doculet.dev',
    password: process.env.TEST_ADMIN_PASSWORD || 'TestPassword123!',
    role: 'admin',
    name: 'Test Admin',
  },
  partner: {
    email: process.env.TEST_PARTNER_EMAIL || 'test.partner@doculet.dev',
    password: process.env.TEST_PARTNER_PASSWORD || 'TestPassword123!',
    role: 'partner',
    name: 'Test Partner',
  },
};

/**
 * Storage state directory for authenticated sessions
 */
export const STORAGE_STATE_DIR = path.join(process.cwd(), 'e2e/.auth');

/**
 * Get the storage state file path for a given role
 */
export function getStorageStatePath(role: UserRole): string {
  return path.join(STORAGE_STATE_DIR, `${role}.json`);
}

/**
 * Check if a valid storage state exists for a role
 */
export function hasValidStorageState(role: UserRole): boolean {
  const statePath = getStorageStatePath(role);
  if (!fs.existsSync(statePath)) {
    return false;
  }

  try {
    const state = JSON.parse(fs.readFileSync(statePath, 'utf-8'));
    // Check if storage state has cookies (basic validation)
    return Array.isArray(state.cookies) && state.cookies.length > 0;
  } catch {
    return false;
  }
}

/**
 * Authentication helper class for managing test user sessions
 */
export class AuthHelper {
  constructor(
    private readonly page: Page,
    private readonly context: BrowserContext
  ) {}

  /**
   * Navigate to login page
   */
  async goToLogin(): Promise<void> {
    await this.page.goto('/login');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Navigate to signup page
   */
  async goToSignup(): Promise<void> {
    await this.page.goto('/signup');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Perform login with email and password
   */
  async login(email: string, password: string): Promise<void> {
    await this.goToLogin();

    // Fill in login form - use more specific selectors to avoid strict mode violations
    const emailInput = this.page.getByLabel(/email/i).first();
    await emailInput.fill(email);
    
    // Password field - use input type to avoid matching the show/hide button
    const passwordInput = this.page.locator('input[type="password"][name="password"], input[type="password"][id="password"]').first();
    await passwordInput.fill(password);

    // Submit form
    await this.page.getByRole('button', { name: /sign in|log in|login/i }).click();

    // Wait for navigation to dashboard or error
    await Promise.race([
      this.page.waitForURL(/\/(student|sponsor|university|admin|partner)/, { timeout: 15000 }),
      this.page.waitForSelector('[data-testid="error"], [role="alert"]', { timeout: 5000 }).catch(() => null),
    ]);
  }

  /**
   * Login as a specific role
   */
  async loginAs(role: UserRole): Promise<void> {
    const credentials = TEST_USERS[role];
    await this.login(credentials.email, credentials.password);
  }

  /**
   * Perform logout
   */
  async logout(): Promise<void> {
    // Try to find and click logout button/link
    const logoutButton = this.page.getByRole('button', { name: /log ?out|sign ?out/i });
    const logoutLink = this.page.getByRole('link', { name: /log ?out|sign ?out/i });

    const logoutElement = (await logoutButton.count()) > 0 ? logoutButton : logoutLink;

    if ((await logoutElement.count()) > 0) {
      await logoutElement.click();
      await this.page.waitForURL('/login');
    } else {
      // If no logout button found, try to open user menu first
      const userMenu = this.page.getByRole('button', { name: /user menu|profile|account/i });
      if ((await userMenu.count()) > 0) {
        await userMenu.click();
        await this.page.getByRole('menuitem', { name: /log ?out|sign ?out/i }).click();
        await this.page.waitForURL('/login');
      }
    }
  }

  /**
   * Check if user is currently logged in
   */
  async isLoggedIn(): Promise<boolean> {
    // Check for presence of logout button or user avatar
    const indicators = [
      this.page.getByRole('button', { name: /log ?out|sign ?out/i }),
      this.page.getByRole('link', { name: /log ?out|sign ?out/i }),
      this.page.getByTestId('user-avatar'),
      this.page.getByTestId('user-menu'),
    ];

    for (const indicator of indicators) {
      if ((await indicator.count()) > 0) {
        return true;
      }
    }

    return false;
  }

  /**
   * Save the current authentication state to file
   */
  async saveStorageState(role: UserRole): Promise<void> {
    const statePath = getStorageStatePath(role);

    // Ensure directory exists
    fs.mkdirSync(STORAGE_STATE_DIR, { recursive: true });

    // Save context storage state
    await this.context.storageState({ path: statePath });
  }

  /**
   * Clear all cookies and storage
   */
  async clearSession(): Promise<void> {
    await this.context.clearCookies();
  }

  /**
   * Get the expected dashboard URL for a role
   */
  getDashboardUrl(role: UserRole): string {
    const dashboardPaths: Record<UserRole, string> = {
      student: '/student',
      sponsor: '/sponsor',
      university: '/university',
      admin: '/admin',
      partner: '/partner',
    };
    return dashboardPaths[role];
  }

  /**
   * Verify user is on the correct dashboard for their role
   */
  async verifyDashboard(role: UserRole): Promise<void> {
    const expectedPath = this.getDashboardUrl(role);
    await expect(this.page).toHaveURL(new RegExp(`^${expectedPath}`));
  }

  /**
   * Request password reset for an email
   */
  async requestPasswordReset(email: string): Promise<void> {
    await this.page.goto('/forgot-password');
    await this.page.waitForLoadState('networkidle');

    await this.page.getByLabel(/email/i).fill(email);
    await this.page.getByRole('button', { name: /reset|send|submit/i }).click();
  }
}

/**
 * Extended test fixture type with authentication helpers
 */
export interface AuthFixtures {
  /** Authentication helper instance */
  authHelper: AuthHelper;
  /** Login as student user */
  loginAsStudent: () => Promise<void>;
  /** Login as sponsor user */
  loginAsSponsor: () => Promise<void>;
  /** Login as university user */
  loginAsUniversity: () => Promise<void>;
  /** Login as admin user */
  loginAsAdmin: () => Promise<void>;
  /** Login as partner user */
  loginAsPartner: () => Promise<void>;
  /** Get test user credentials for a role */
  getTestUser: (role: UserRole) => TestUserCredentials;
}

/**
 * Extended Playwright test with authentication fixtures
 * 
 * Note: The "use" parameter here is Playwright's fixture pattern, not React hooks.
 * ESLint is incorrectly flagging these as React hooks.
 */
export const test = base.extend<AuthFixtures>({
  authHelper: async ({ page, context }, use) => {
    const authHelper = new AuthHelper(page, context);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(authHelper);
  },

  loginAsStudent: async ({ authHelper }, use) => {
    const login = async (): Promise<void> => {
      await authHelper.loginAs('student');
    };
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(login);
  },

  loginAsSponsor: async ({ authHelper }, use) => {
    const login = async (): Promise<void> => {
      await authHelper.loginAs('sponsor');
    };
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(login);
  },

  loginAsUniversity: async ({ authHelper }, use) => {
    const login = async (): Promise<void> => {
      await authHelper.loginAs('university');
    };
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(login);
  },

  loginAsAdmin: async ({ authHelper }, use) => {
    const login = async (): Promise<void> => {
      await authHelper.loginAs('admin');
    };
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(login);
  },

  loginAsPartner: async ({ authHelper }, use) => {
    const login = async (): Promise<void> => {
      await authHelper.loginAs('partner');
    };
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(login);
  },

  getTestUser: async ({}, use) => {
    const getUser = (role: UserRole): TestUserCredentials => {
      return TEST_USERS[role];
    };
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(getUser);
  },
});

export { expect };
