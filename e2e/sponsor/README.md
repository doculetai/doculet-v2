# Sponsor Persona End-to-End Tests

## Overview

This test suite (`persona.spec.ts`) provides comprehensive end-to-end testing for the sponsor persona to ensure all sponsor features are accessible in the UI and match the permissions defined in the codebase.

## Sponsor Permissions Tested

The test suite verifies the following sponsor permissions:

- ✅ `attestations:create` - Create attestations
- ✅ `attestations:view:own` - View own attestations
- ✅ `attestations:revoke:own` - Revoke own attestations
- ✅ `students:view:sponsored` - View sponsored students
- ✅ `documents:view:sponsored` - View sponsored student documents
- ✅ `kyc:submit` - Submit KYC information
- ✅ `profile:edit:own` - Edit own profile

## Pages Tested

The test suite covers all sponsor dashboard pages:

1. **Dashboard** (`/sponsor`)
   - Dashboard stats
   - Recent sponsorships
   - Wallet balance

2. **Students Management** (`/sponsor/students`, `/sponsor/students/[id]`)
   - View sponsored students list
   - View individual student details

3. **Attestations** (`/sponsor/attestations`, `/sponsor/attestations/[id]`, `/sponsor/attestations/history`)
   - View attestations list
   - View attestation history
   - View individual attestation details
   - Sign/approve attestations

4. **Documents** (`/sponsor/documents`)
   - View sponsored student documents

5. **Profile** (`/sponsor/profile`)
   - View profile
   - Edit profile

6. **KYC** (`/sponsor/kyc`)
   - Access KYC page
   - Submit KYC information

7. **Wallet** (`/sponsor/wallet`)
   - View wallet balance

8. **Transactions** (`/sponsor/transactions`)
   - View transaction history

9. **Other Pages**
   - `/sponsor/invitations`
   - `/sponsor/verifications`
   - `/sponsor/analytics`
   - `/sponsor/bank-accounts`
   - `/sponsor/disbursements`
   - `/sponsor/notifications`
   - `/sponsor/settings/*`

## Access Control Tests

The test suite also verifies that sponsors **cannot** access:
- Student-only pages (`/student/*`)
- University-only pages (`/university/*`)
- Admin-only pages (`/admin/*`)

## Running the Tests

### Prerequisites

1. **Start the development server:**
   ```bash
   npm run dev
   ```

2. **Ensure test users exist:**
   ```bash
   npm run test:create-users
   ```

   Or set environment variables:
   ```bash
   export TEST_SPONSOR_EMAIL=test.sponsor@example.com
   export TEST_SPONSOR_PASSWORD=TestPassword123!
   ```

### Run All Sponsor Tests

```bash
npm run test:e2e -- e2e/sponsor/persona.spec.ts
```

### Run with UI Mode (for debugging)

```bash
npm run test:e2e:ui -- e2e/sponsor/persona.spec.ts
```

### Run in Headed Mode (see browser)

```bash
npm run test:e2e:headed -- e2e/sponsor/persona.spec.ts
```

### Skip Authentication Setup (if test users don't exist)

```bash
TEST_SKIP_AUTH=true npm run test:e2e -- e2e/sponsor/persona.spec.ts
```

## Test Structure

The test suite is organized into the following test groups:

1. **Dashboard Access** - Tests dashboard loading and stats display
2. **Navigation and Page Access** - Tests navigation to all sponsor pages
3. **Students Management** - Tests `students:view:sponsored` permission
4. **Attestations Management** - Tests attestation-related permissions
5. **Documents Access** - Tests `documents:view:sponsored` permission
6. **Profile Management** - Tests `profile:edit:own` permission
7. **KYC Submission** - Tests `kyc:submit` permission
8. **Wallet and Transactions** - Tests wallet and transaction features
9. **Access Control** - Tests that sponsor cannot access other roles' pages
10. **API Endpoints Access** - Tests API endpoint accessibility
11. **Responsive Design** - Tests mobile responsiveness
12. **Error Handling** - Tests error handling and graceful degradation

## Expected Behavior

- All sponsor pages should load successfully
- Navigation should work correctly
- Sponsor should be able to perform all allowed actions
- Sponsor should be blocked from accessing other roles' pages
- API endpoints should be accessible (not return 403)
- Pages should be responsive on mobile devices
- Errors should be handled gracefully

## Troubleshooting

### Authentication Failures

If authentication setup fails:

1. Check that the dev server is running on `http://localhost:3000`
2. Verify test users exist in the database
3. Check that test user credentials are correct in environment variables
4. Try running with `TEST_SKIP_AUTH=true` to skip auth setup

### Page Not Found Errors

If pages return 404:

1. Verify all sponsor pages exist in `src/app/(dashboard)/sponsor/`
2. Check that routes are properly configured
3. Ensure the build is up to date: `npm run build`

### Timeout Errors

If tests timeout:

1. Increase timeout in `playwright.config.ts`
2. Check network connectivity
3. Verify the dev server is responsive
4. Check for console errors in the browser

## Related Files

- `src/domain/user/value-objects/user-role.ts` - Sponsor permissions definition
- `src/app/(dashboard)/sponsor/` - Sponsor dashboard pages
- `src/app/api/v2/sponsor/` - Sponsor API endpoints
- `e2e/fixtures/auth.fixture.ts` - Test user credentials
- `e2e/global-setup.ts` - Authentication setup

