# Test Generation Guide

This guide provides patterns and templates for generating the remaining tests efficiently.

## Value Object Test Template

```typescript
/**
 * {ValueObjectName} Value Object Tests
 */
import { describe, it, expect } from 'vitest'
import { {ValueObjectName} } from '../{value-object-name}'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('{ValueObjectName}', () => {
  describe('create factory method', () => {
    it('should create valid value object', () => {
      const result = {ValueObjectName}.create(validValue)
      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject invalid input', () => {
      const result = {ValueObjectName}.create(invalidValue)
      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('equality', () => {
    it('should be equal to same value', () => {
      const vo1 = {ValueObjectName}.create(value).value
      const vo2 = {ValueObjectName}.create(value).value
      expect(vo1.equals(vo2)).toBe(true)
    })
  })
})
```

## Aggregate Test Template

```typescript
/**
 * {AggregateName} Aggregate Root Tests
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { {AggregateName} } from '../{aggregate-name}'
import { Result } from '@/domain/shared/types'

describe('{AggregateName}', () => {
  let validProps: Create{AggregateName}Props

  beforeEach(() => {
    validProps = {
      // Initialize valid props
    }
  })

  describe('create factory method', () => {
    it('should create aggregate', () => {
      const result = {AggregateName}.create(validProps)
      expect(Result.isOk(result)).toBe(true)
    })

    it('should raise domain events', () => {
      const aggregate = {AggregateName}.create(validProps).value
      expect(aggregate.domainEvents.length).toBeGreaterThan(0)
    })
  })

  describe('business methods', () => {
    it('should perform business logic', () => {
      const aggregate = {AggregateName}.create(validProps).value
      aggregate.clearDomainEvents()
      
      aggregate.performAction()
      
      expect(aggregate.domainEvents.length).toBeGreaterThan(0)
    })
  })
})
```

## Application Layer Test Template

```typescript
/**
 * {CommandName} Command Handler Tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { {CommandName}Handler } from '../{command-name}'
import { {CommandName} } from '../commands/{command-name}'
import { createMock{Repository}Repository } from '@/test'

describe('{CommandName}Handler', () => {
  let handler: {CommandName}Handler
  let mockRepository: ReturnType<typeof createMock{Repository}Repository>

  beforeEach(() => {
    mockRepository = createMock{Repository}Repository()
    handler = new {CommandName}Handler(mockRepository)
  })

  it('should execute command successfully', async () => {
    mockRepository.findById.mockResolvedValue(Result.ok(existingEntity))
    
    const command = new {CommandName}({ /* props */ })
    const result = await handler.execute(command)

    expect(Result.isOk(result)).toBe(true)
  })
})
```

## API Route Test Template

```typescript
/**
 * {RouteName} API Route Tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from '../route'
import { createMockRequest, createMockUser } from '../__tests__/test-utils'

describe('POST /api/v2/{route}', () => {
  it('should handle successful request', async () => {
    const request = createMockRequest({ /* body */ })
    const user = createMockUser({ role: 'student' })

    const response = await POST(request, { params: {} })

    expect(response.status).toBe(200)
  })
})
```

## E2E Test Template

```typescript
/**
 * {JourneyName} E2E Tests
 */
import { test, expect } from '@playwright/test'
import { login, waitForNavigation } from '@/tests/shared/e2e-helpers'

test.describe('{JourneyName}', () => {
  test('should complete journey', async ({ page }) => {
    await login(page, 'test@example.com', 'password')
    await page.goto('/{route}')
    
    // Perform actions
    await page.fill('input[name="field"]', 'value')
    await page.click('button[type="submit"]')
    
    await waitForNavigation(page)
    await expect(page).toHaveURL(/{expected-url}/)
  })
})
```

## Quick Test Checklist

For each component to test:

1. **Value Objects:**
   - [ ] Factory method (create)
   - [ ] Validation (invalid inputs)
   - [ ] Equality
   - [ ] Special methods (if any)

2. **Aggregates:**
   - [ ] Factory method (create)
   - [ ] Domain events
   - [ ] Business logic methods
   - [ ] Invariant enforcement
   - [ ] State transitions

3. **Application Layer:**
   - [ ] Command handlers
   - [ ] Query handlers
   - [ ] Error handling
   - [ ] Result types

4. **API Routes:**
   - [ ] Success cases
   - [ ] Validation errors
   - [ ] Authentication/authorization
   - [ ] Error handling

5. **E2E:**
   - [ ] Happy path
   - [ ] Error scenarios
   - [ ] Edge cases

## Automated Test Generation

Consider using these patterns to generate tests programmatically:

1. **Value Objects:** Most follow the same pattern - create, validate, equality
2. **Aggregates:** Similar structure - create, events, business methods
3. **Commands/Queries:** Similar handler pattern with mocked repositories

Use the existing tests as templates and adapt for each component.

