# User Journey Tests - Complete Epic Coverage

This directory contains comprehensive end-to-end tests for all user journeys, epics, and acceptance criteria across the Doculet platform.

## Overview

These tests validate complete user workflows from start to finish, ensuring all acceptance criteria are met for each epic. Tests are organized by user role and cover:

- ✅ Complete onboarding flows
- ✅ Document management and verification
- ✅ Application processes
- ✅ Payment and wallet management
- ✅ Cross-role interactions
- ✅ Administrative functions

## Test Structure

```
e2e/journeys/
├── student/                    # Student user journeys
│   ├── onboarding-journey.spec.ts
│   ├── document-verification-journey.spec.ts
│   ├── university-application-journey.spec.ts
│   ├── sponsor-management-journey.spec.ts
│   ├── wallet-credits-journey.spec.ts
│   ├── kyc-identity-journey.spec.ts
│   ├── certificate-sharing-journey.spec.ts
│   ├── bank-account-journey.spec.ts
│   └── notifications-journey.spec.ts
├── sponsor/                    # Sponsor user journeys
│   ├── attestation-journey.spec.ts
│   ├── student-invitation-journey.spec.ts
│   ├── disbursement-journey.spec.ts
│   └── analytics-journey.spec.ts
├── university/                 # University user journeys
│   ├── application-management-journey.spec.ts
│   ├── verification-queue-journey.spec.ts
│   ├── program-management-journey.spec.ts
│   ├── team-management-journey.spec.ts
│   └── reports-journey.spec.ts
├── admin/                      # Admin user journeys
│   ├── user-management-journey.spec.ts
│   ├── fraud-review-journey.spec.ts
│   ├── document-review-journey.spec.ts
│   ├── verification-override-journey.spec.ts
│   └── system-settings-journey.spec.ts
├── partner/                    # Partner user journeys
│   ├── api-management-journey.spec.ts
│   └── team-management-journey.spec.ts
└── cross-role/                 # Cross-role interactions
    └── document-sharing-journey.spec.ts
```

## Running Tests

### All Journey Tests
```bash
npm run test:e2e:journeys
```

### By Role
```bash
# Student journeys
npm run test:e2e:journeys:student

# Sponsor journeys
npm run test:e2e:journeys:sponsor

# University journeys
npm run test:e2e:journeys:university

# Admin journeys
npm run test:e2e:journeys:admin

# Partner journeys
npm run test:e2e:journeys:partner

# Cross-role journeys
npm run test:e2e:journeys:cross-role
```

### Specific Journey
```bash
npx playwright test e2e/journeys/student/onboarding-journey.spec.ts
```

## Test Coverage

### Student Journeys (9 tests)

1. **Onboarding Journey**
   - Registration
   - Email verification
   - Profile completion
   - Identity verification
   - University selection
   - Program selection
   - Terms acceptance

2. **Document Verification Journey**
   - Document upload
   - Document processing
   - Verification request
   - Status tracking
   - Certificate generation
   - Document sharing

3. **University Application Journey**
   - University exploration
   - Program selection
   - Application creation
   - Status tracking
   - Document requirements
   - Application submission

4. **Sponsor Management Journey**
   - Sponsor invitation
   - Invitation acceptance
   - Sponsor relationship management

5. **Wallet and Credits Journey**
   - Balance viewing
   - Credit purchase
   - Payment processing
   - Transaction history
   - Bank account linking

6. **KYC and Identity Journey**
   - BVN verification
   - NIN verification
   - Document submission
   - Status tracking
   - Retry on failure

7. **Certificate Sharing Journey**
   - Certificate viewing
   - Share link generation
   - Link revocation
   - Access management

8. **Bank Account Journey**
   - Account linking (Mono)
   - Statement fetching
   - Account management
   - Disconnection

9. **Notifications Journey**
   - Notification viewing
   - Mark as read
   - Dismissal
   - Preference management

### Sponsor Journeys (4 tests)

1. **Attestation Journey**
   - Student selection
   - Attestation creation
   - Document review
   - Status tracking
   - Revocation

2. **Student Invitation Journey**
   - Invitation sending
   - Status tracking
   - Resend functionality
   - Cancellation

3. **Disbursement Journey**
   - Disbursement creation
   - Student selection
   - Amount allocation
   - History tracking

4. **Analytics Journey**
   - Dashboard viewing
   - Metrics display
   - Date filtering
   - Report export

### University Journeys (5 tests)

1. **Application Management Journey**
   - Application review
   - Approval/rejection
   - Status updates
   - Student notification

2. **Verification Queue Journey**
   - Queue viewing
   - Verification review
   - Approval/rejection
   - Status filtering

3. **Program Management Journey**
   - Program creation
   - Program editing
   - Activation/deactivation
   - Program listing

4. **Team Management Journey**
   - Member invitation
   - Role assignment
   - Member removal
   - Permission management

5. **Reports Journey**
   - Report generation
   - Filtering
   - Export functionality
   - History viewing

### Admin Journeys (5 tests)

1. **User Management Journey**
   - User listing
   - Filtering and search
   - User details
   - Suspension/activation
   - Role changes

2. **Fraud Review Journey**
   - Fraud dashboard
   - Flagged item review
   - Action taking
   - Rule configuration

3. **Document Review Journey**
   - Document listing
   - Review and approval
   - Deletion
   - Status management

4. **Verification Override Journey**
   - Verification viewing
   - Status override
   - Manual review
   - Note addition

5. **System Settings Journey**
   - Settings viewing
   - Configuration updates
   - Validation
   - Save functionality

### Partner Journeys (2 tests)

1. **API Management Journey**
   - API key creation
   - Key revocation
   - Webhook configuration
   - Sandbox testing
   - Analytics viewing

2. **Team Management Journey**
   - Member invitation
   - Permission assignment
   - Member removal

### Cross-Role Journeys (1 test)

1. **Document Sharing Journey**
   - Student to sponsor sharing
   - Student to university sharing
   - Share link access
   - Access revocation
   - Recipient viewing

## Acceptance Criteria Coverage

Each journey test validates:

- ✅ **Functional Requirements**: All features work as expected
- ✅ **User Flows**: Complete workflows from start to finish
- ✅ **Error Handling**: Graceful error handling and recovery
- ✅ **Validation**: Input validation and error messages
- ✅ **Status Tracking**: Status updates and notifications
- ✅ **Permissions**: Role-based access control
- ✅ **Data Integrity**: Data persistence and accuracy

## Test Patterns

### Common Patterns Used

1. **Progressive Navigation**: Tests navigate through multi-step flows
2. **Conditional Actions**: Tests handle optional elements gracefully
3. **Status Verification**: Tests verify state changes and updates
4. **Error Scenarios**: Tests validate error handling
5. **Cross-Page Flows**: Tests span multiple pages

### Best Practices

- Tests are independent and can run in any order
- Tests handle missing elements gracefully
- Tests verify both positive and negative scenarios
- Tests include timeout handling for async operations
- Tests use descriptive names and clear structure

## Integration with Other Tests

These journey tests complement:

- **Persona Tests** (`e2e/student/persona.spec.ts`, etc.): Focus on page accessibility
- **Component Tests** (`e2e/ui/`): Focus on UI rendering
- **UX Tests** (`e2e/ux/`): Focus on user experience
- **Performance Tests** (`e2e/performance/`): Focus on performance metrics
- **Security Tests** (`e2e/enterprise/`): Focus on security validation

## Maintenance

When adding new features:

1. Create a new journey test file in the appropriate role directory
2. Follow the existing test structure and patterns
3. Document acceptance criteria in test comments
4. Update this README with new test coverage
5. Ensure tests are independent and can run in parallel

## Troubleshooting

### Tests Failing

1. **Check authentication**: Ensure test users exist and are properly authenticated
2. **Verify data**: Some tests require existing data (documents, applications, etc.)
3. **Check selectors**: UI may have changed - update selectors as needed
4. **Review timing**: Some operations may need longer timeouts

### Flaky Tests

1. **Increase timeouts**: Add explicit waits for async operations
2. **Add retries**: Use Playwright's retry mechanism
3. **Verify state**: Ensure test data is in expected state before assertions
4. **Check dependencies**: Some tests may depend on previous steps completing

## Next Steps

1. **Run all tests**: `npm run test:e2e:journeys`
2. **Fix failures**: Address any failing tests
3. **Add coverage**: Identify missing journeys and add tests
4. **Optimize**: Improve test performance and reliability
5. **Document**: Keep this README updated with changes

---

**Total Journey Tests**: 26 test files covering all major user workflows and acceptance criteria.

