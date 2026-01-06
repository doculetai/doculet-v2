# Persona E2E Tests - Complete User Journey Testing

This directory contains comprehensive end-to-end tests for all user personas in the Doculet application.

## Overview

Each persona test suite validates:
- ✅ Dashboard access and navigation
- ✅ All role-specific pages and features
- ✅ Permission-based access control
- ✅ API endpoint accessibility
- ✅ Responsive design
- ✅ Error handling

## Test Suites

### 1. Student Persona (`e2e/student/persona.spec.ts`)
**Permissions Tested:**
- `documents:upload`, `documents:view:own`, `documents:delete:own`
- `verification:request`, `verification:view:own`
- `certificates:view:own`, `certificates:share`
- `sponsors:invite`, `sponsors:view:own`
- `profile:edit:own`

**Pages Tested:**
- `/student` - Dashboard
- `/student/documents` - Document management
- `/student/verifications` - Verification requests
- `/student/wallet` - Wallet balance
- `/student/applications` - University applications
- `/student/bank-accounts` - Bank account management
- `/student/certificates` - Certificate management
- `/student/credits` - Credit purchase
- `/student/explore` - University discovery
- `/student/kyc` - KYC verification
- `/student/notifications` - Notifications
- `/student/sponsors` - Sponsor management
- `/student/profile` - Profile management
- `/student/share` - Share management
- `/student/settings/*` - Settings pages

### 2. Sponsor Persona (`e2e/sponsor/persona.spec.ts`)
**Permissions Tested:**
- `attestations:create`, `attestations:view:own`, `attestations:revoke:own`
- `students:view:sponsored`
- `documents:view:sponsored`
- `kyc:submit`
- `profile:edit:own`

**Pages Tested:**
- `/sponsor` - Dashboard
- `/sponsor/students` - Sponsored students
- `/sponsor/attestations` - Attestation management
- `/sponsor/notifications` - Notifications
- `/sponsor/profile` - Profile
- `/sponsor/kyc` - KYC verification
- `/sponsor/bank-accounts` - Bank accounts
- `/sponsor/disbursements` - Disbursements
- `/sponsor/analytics` - Analytics
- `/sponsor/transactions` - Transactions
- `/sponsor/settings/*` - Settings pages

### 3. University Persona (`e2e/university/persona.spec.ts`)
**Permissions Tested:**
- `verification:view:shared`
- `verification:request:batch`
- `students:view:applicants`
- `certificates:verify`
- `api:access`
- `team:manage`
- `profile:edit:own`

**Pages Tested:**
- `/university` - Dashboard
- `/university/applications` - Application management
- `/university/students` - Student directory
- `/university/programs` - Program management
- `/university/verify` - Manual verification
- `/university/verifications/[id]` - Verification details
- `/university/analytics` - Analytics
- `/university/reports` - Reports
- `/university/import` - Bulk import
- `/university/api` - API management
- `/university/team` - Team management
- `/university/notifications` - Notifications
- `/university/profile` - Profile
- `/university/settings/*` - Settings pages

### 4. Admin Persona (`e2e/admin/persona.spec.ts`)
**Permissions Tested:**
- All admin permissions (full system access)
- User management
- University/institution management
- System configuration
- Audit logs access

**Pages Tested:**
- `/admin` - Dashboard
- `/admin/users` - User management
- `/admin/universities` - University management
- `/admin/documents` - Document management
- `/admin/verifications` - Verification queue
- `/admin/transactions` - Financial transactions
- `/admin/analytics` - Analytics
- `/admin/revenue` - Revenue analytics
- `/admin/fraud` - Fraud queue
- `/admin/audit` - Audit logs
- `/admin/support` - Support tickets
- `/admin/agents` - AI agent management
- `/admin/content` - CMS
- `/admin/credits` - Credit management
- `/admin/emails` - Email templates
- `/admin/features` - Feature flags
- `/admin/institutions` - Institution management
- `/admin/notifications` - System notifications
- `/admin/platform` - Integrations
- `/admin/sso` - SSO configuration
- `/admin/settings` - Admin settings
- `/admin/payments` - Payments
- `/admin/security` - Security settings

## Running Tests

### Run All Persona Tests in Parallel
```bash
npm run test:e2e:personas:parallel
```

### Run Individual Persona Tests
```bash
# Student
npx playwright test e2e/student/persona.spec.ts

# Sponsor
npx playwright test e2e/sponsor/persona.spec.ts

# University
npx playwright test e2e/university/persona.spec.ts

# Admin
npx playwright test e2e/admin/persona.spec.ts
```

### Run with UI Mode (Interactive)
```bash
npm run test:e2e:ui -- e2e/student/persona.spec.ts
```

### Run in Headed Mode (See Browser)
```bash
npm run test:e2e:headed -- e2e/student/persona.spec.ts
```

## Test User Credentials

Test users are created by the `scripts/create-test-users.ts` script:

- **Student**: `test.student@example.com` / `TestPassword123!`
- **Sponsor**: `test.sponsor@example.com` / `TestPassword123!`
- **University**: `test.university@example.com` / `TestPassword123!`
- **Admin**: `test.admin@example.com` / `TestPassword123!`
- **Partner**: `test.partner@example.com` / `TestPassword123!`

## Prerequisites

1. **Test Users Created**: Run `npm run test:create-users` to create test users
2. **Dev Server Running**: Ensure `npm run dev` is running on port 3000
3. **Supabase Running**: Local Supabase instance must be running
4. **Database Migrations**: All migrations must be applied

## Test Structure

Each persona test suite follows this structure:

1. **Dashboard Access** - Verify dashboard loads and displays correctly
2. **Navigation and Page Access** - Test all role-specific pages
3. **Feature-Specific Tests** - Test permissions and features
4. **Access Control** - Verify users cannot access other roles' pages
5. **API Endpoints** - Verify API accessibility
6. **Responsive Design** - Test mobile viewport
7. **Error Handling** - Test graceful error handling

## Troubleshooting

### Login Failures
If login fails during test setup:
1. Verify test users exist: `npm run test:create-users`
2. Check Supabase Auth users exist
3. Verify dev server is running: `curl http://localhost:3000`
4. Check login page loads: `curl http://localhost:3000/login`

### Timeout Errors
- Increase timeout in `playwright.config.ts`
- Check network connectivity
- Verify dev server is responsive

### Missing Pages
- Check that pages exist in `src/app/(dashboard)/[role]/`
- Verify route permissions in layout files
- Check RLS policies in database

## Continuous Integration

These tests are designed to run in CI/CD pipelines:
- Parallel execution for speed
- Retry logic for flaky tests
- Screenshot and video capture on failure
- Trace collection for debugging

## Contributing

When adding new features:
1. Add corresponding tests to the appropriate persona test suite
2. Test both positive (allowed) and negative (forbidden) cases
3. Update this README with new pages/features tested
4. Ensure tests pass before merging

