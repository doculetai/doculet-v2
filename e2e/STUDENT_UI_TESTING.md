# Student UI Testing Setup

## Overview

Comprehensive UI testing setup for student dashboard pages using Playwright.

## Test Files Created

1. **`e2e/student/dashboard.spec.ts`** - Tests for student dashboard:
   - Page load and navigation
   - Stats grid display
   - Documents section
   - Wallet balance
   - Navigation to other pages
   - Loading and error states
   - Mobile responsiveness

2. **`e2e/student/documents.spec.ts`** - Tests for documents page:
   - Document listing
   - Upload navigation
   - Filtering and search
   - Document details
   - Pagination
   - Accessibility

3. **`e2e/student/wallet.spec.ts`** - Tests for wallet page:
   - Balance display
   - Transaction history
   - Credits navigation
   - Filtering
   - Pagination

4. **`e2e/student/profile.spec.ts`** - Tests for profile page:
   - Profile information display
   - Settings navigation
   - Profile editing

## Issues Fixed

### 1. Auth Setup Selector Issues

**Problem:** Password field selector was matching both the input and "Show password" button.

**Fix:** Updated selectors in `e2e/auth.setup.ts` and `e2e/global-setup.ts` to use specific input selectors:
```typescript
const emailInput = page.locator('input[type="email"], input[name="email"]').first();
const passwordInput = page.locator('input[type="password"], input[name="password"]').first();
```

**Problem:** Submit button selector was matching both "Sign in" and "Sign in with Google" buttons.

**Fix:** Updated to use submit button specifically:
```typescript
const submitButton = page.locator('button[type="submit"]').or(
  page.getByRole('button', { name: /^sign in$/i, exact: true })
).first();
```

### 2. Test User Configuration

Test users are configured via environment variables:
- `TEST_STUDENT_EMAIL` (default: `test.student@example.com`)
- `TEST_STUDENT_PASSWORD` (default: `TestPassword123!`)
- Similar for sponsor, university, and admin roles

**Note:** Test users must exist in the database before running tests.

## Running Tests

### Run all student tests:
```bash
npm run test:e2e:chromium -- e2e/student/
```

### Run specific test file:
```bash
npm run test:e2e:chromium -- e2e/student/dashboard.spec.ts
```

### Run with UI mode (interactive):
```bash
npm run test:e2e:ui -- e2e/student/
```

### Run in headed mode (see browser):
```bash
npm run test:e2e:headed -- e2e/student/
```

## Next Steps

1. **Create Test Users:** Ensure test users exist in the database or create them via script
2. **Fix Login Flow:** Debug why login isn't redirecting to dashboard
3. **Add More Tests:** Expand coverage for:
   - Document upload flow
   - Payment processing
   - Settings pages
   - Error scenarios
4. **Visual Regression:** Add screenshot comparison tests
5. **Accessibility:** Add more a11y checks using @axe-core/playwright

## Test Structure

Tests use Playwright's best practices:
- Page Object Model pattern (via `BasePage` class)
- Authentication fixtures for reusable login
- Proper waiting strategies (networkidle, selectors)
- Error handling and graceful degradation
- Mobile responsiveness testing
- Accessibility checks

## Configuration

Tests are configured in `playwright.config.ts`:
- Uses authenticated sessions stored in `e2e/.auth/`
- Supports multiple browsers (Chromium, Firefox, WebKit)
- Mobile viewport testing
- Screenshot and video on failure
- Trace collection for debugging

