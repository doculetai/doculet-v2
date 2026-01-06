# Comprehensive Testing Guide

## Overview

This guide covers the comprehensive testing suite for UI, UX, scaling, and enterprise testing.

## Test Structure

```
e2e/
├── ui/                    # UI component rendering tests
│   └── component-rendering.spec.ts
├── ux/                    # UX flow and accessibility tests
│   ├── user-flows.spec.ts
│   └── accessibility.spec.ts
├── performance/           # Performance and load tests
│   └── load-testing.spec.ts
├── enterprise/            # Enterprise security tests
│   └── security.spec.ts
└── integration/           # API integration tests
    └── api-integration.spec.ts
```

## Running Tests

### All Tests
```bash
npm run test:e2e:comprehensive
```

### By Category

**UI Tests:**
```bash
npm run test:e2e:ui
```

**UX Tests:**
```bash
npm run test:e2e:ux
```

**Performance Tests:**
```bash
npm run test:e2e:performance
```

**Security Tests:**
```bash
npm run test:e2e:security
```

**Integration Tests:**
```bash
npm run test:e2e:integration
```

### Interactive Mode
```bash
npm run test:e2e:ui
```

### Debug Mode
```bash
npm run test:e2e:debug
```

## Test Categories

### 1. UI Component Tests (`e2e/ui/`)

Tests for component rendering, visibility, and basic interactions:

- Button components (primary, secondary, loading states)
- Form components (inputs, validation, error states)
- Card components (spacing, borders, shadows)
- Navigation components (menus, links, active states)
- Modal/Dialog components (open, close, focus)
- Responsive design (mobile, tablet, desktop)
- Loading states (spinners, skeletons)
- Error states (error messages, retry)

**Key Features:**
- Cross-browser compatibility
- Multiple viewport testing
- Component interaction testing
- Visual regression prevention

### 2. UX Flow Tests (`e2e/ux/`)

Tests for complete user journeys and workflows:

- Registration and onboarding flows
- Authentication flows (login, logout, password reset)
- Document upload and verification flows
- Dashboard navigation flows
- Search and filter flows
- Form submission flows
- Error recovery flows
- Keyboard navigation flows

**Key Features:**
- End-to-end user journeys
- Error handling validation
- Flow completion verification
- User experience validation

### 3. Accessibility Tests (`e2e/ux/accessibility.spec.ts`)

WCAG 2.1 AA compliance tests:

- Heading hierarchy
- ARIA labels and roles
- Form labels and associations
- Color contrast
- Screen reader support
- Focus indicators
- Image alt text
- Link text quality
- Keyboard navigation
- Dynamic content announcements

**Key Features:**
- Automated accessibility scanning
- WCAG compliance checking
- Screen reader compatibility
- Keyboard-only navigation

### 4. Performance Tests (`e2e/performance/`)

Performance metrics and load testing:

- Page load times (FCP, LCP, TTI)
- Cumulative Layout Shift (CLS)
- Resource loading optimization
- Image optimization
- JavaScript bundle size
- API response times
- Concurrent request handling
- Memory management
- Scalability (large lists, rapid interactions)
- Network condition handling (3G, offline)

**Key Features:**
- Core Web Vitals monitoring
- Resource optimization validation
- Load time benchmarking
- Memory leak detection

### 5. Enterprise Security Tests (`e2e/enterprise/`)

Security and compliance testing:

- Authentication security (SQL injection, XSS prevention)
- Authorization and access control
- Data protection (sensitive data exposure)
- Input sanitization
- CSRF protection
- Session management
- Security headers
- API security (rate limiting, validation)
- Compliance (privacy policy, terms, DNT)

**Key Features:**
- Security vulnerability testing
- Access control validation
- Data protection verification
- Compliance checking

### 6. Integration Tests (`e2e/integration/`)

API integration and end-to-end testing:

- Public API endpoints
- Authentication API
- Protected endpoints
- Error handling
- Response format validation
- CORS headers

**Key Features:**
- API contract testing
- Error response validation
- Integration flow testing

## Test Configuration

### Playwright Config

Tests are configured in `playwright.config.ts`:

- Multiple browser support (Chromium, Firefox, WebKit)
- Mobile viewport testing
- Parallel execution
- Screenshot on failure
- Video recording on failure
- Trace collection for debugging

### Environment Variables

Required for test execution:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Best Practices

### 1. Test Organization

- Group related tests in describe blocks
- Use descriptive test names
- Keep tests independent
- Clean up after tests

### 2. Test Data

- Use test fixtures for authentication
- Create isolated test data
- Clean up test data after tests
- Use unique identifiers

### 3. Assertions

- Use specific assertions
- Check both positive and negative cases
- Verify error states
- Test edge cases

### 4. Performance

- Use `waitForLoadState` appropriately
- Avoid unnecessary waits
- Use `networkidle` for full page loads
- Use `domcontentloaded` for faster checks

### 5. Maintenance

- Update tests when UI changes
- Keep test selectors stable
- Use data attributes for test selectors
- Document test assumptions

## CI/CD Integration

### GitHub Actions Example

```yaml
name: E2E Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:e2e:comprehensive
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

## Test Results

Test results are stored in:

- **HTML Report**: `playwright-report/index.html`
- **Database**: Test results saved to Supabase (if configured)
- **Artifacts**: Screenshots, videos, traces in `test-results/`

View results:
```bash
npm run test:e2e:report
```

Or view in admin dashboard:
```
/admin/tests
```

## Troubleshooting

### Tests Failing

1. **Check server is running**: `npm run dev`
2. **Verify environment variables**: `npm run check:env`
3. **Check browser installation**: `npx playwright install`
4. **Review test logs**: Check `test-results/` directory

### Flaky Tests

1. **Increase timeouts**: Adjust in `playwright.config.ts`
2. **Add explicit waits**: Use `waitForLoadState`
3. **Check for race conditions**: Review test order
4. **Verify test isolation**: Ensure tests don't depend on each other

### Performance Issues

1. **Reduce parallelism**: Adjust `workers` in config
2. **Use headless mode**: Default in CI
3. **Optimize test data**: Reduce test data size
4. **Cache resources**: Use `reuseExistingServer`

## Next Steps

1. **Apply Migration**: Run `supabase/migrations/20260117000001_create_test_tables.sql`
2. **Run Tests**: Execute `npm run test:e2e:comprehensive`
3. **Review Results**: Check `playwright-report/` and `/admin/tests`
4. **Fix Issues**: Address any failing tests
5. **Integrate CI**: Add to CI/CD pipeline

## Resources

- [Playwright Documentation](https://playwright.dev)
- [Axe Core Documentation](https://github.com/dequelabs/axe-core)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Web Vitals](https://web.dev/vitals/)

