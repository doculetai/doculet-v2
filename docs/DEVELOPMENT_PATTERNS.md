# Development Patterns - Reusable Implementation Guide

## Overview

This document outlines the standard patterns used throughout the Doculet application for implementing features. These patterns ensure consistency, maintainability, and proper separation of concerns following Domain-Driven Design (DDD) and Clean Architecture principles.

---

## Pattern 1: Admin Action on User/Entity (Suspend Example)

This pattern is used for admin actions that modify entity state (suspend, activate, deactivate, etc.).

### Step-by-Step Implementation

#### 1. Domain Layer - Command & Handler

**Location**: `src/application/{domain}/commands/{action}-{entity}.ts`

```typescript
/**
 * {Action} {Entity} Command
 *
 * {Description of what this command does}
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { {Entity}Id } from '@/domain/shared/value-objects/{entity}-id'
import type { I{Entity}Repository } from '@/domain/{domain}/repositories'

/**
 * Command to {action} a {entity}
 */
export class {Action}{Entity}Command extends BaseCommand<void> {
  readonly commandType = '{domain}.{action}{Entity}'

  constructor(
    readonly {entity}Id: string,
    readonly {action}edBy: string,  // Admin user ID
    readonly reason: string,         // Required for audit
    readonly {additionalParams}?: {type},  // Optional params
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for {Action}{Entity}Command
 */
export class {Action}{Entity}Handler implements ICommandHandler<{Action}{Entity}Command, void> {
  readonly handlesCommand = '{domain}.{action}{Entity}'

  constructor(private readonly repository: I{Entity}Repository) {}

  async execute(command: {Action}{Entity}Command): Promise<Result<void, ApplicationError>> {
    // 1. Validate {entity} ID
    const {entity}IdResult = {Entity}Id.create(command.{entity}Id)
    if (!Result.isOk({entity}IdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid {entity} ID format'
        )
      )
    }

    // 2. Validate {action}edBy
    if (!command.{action}edBy || command.{action}edBy.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          '{Action}ed by user ID is required'
        )
      )
    }

    // 3. Validate reason (if required)
    if (!command.reason || command.reason.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          '{Action} reason is required'
        )
      )
    }

    // 4. Load the {entity}
    const {entity}Result = await this.repository.findById({entity}IdResult.value)
    if (!Result.isOk({entity}Result)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `{Entity} not found: ${command.{entity}Id}`
        )
      )
    }

    const {entity} = {entity}Result.value

    // 5. Perform domain operation
    const {action}Result = {entity}.{action}(command.{action}edBy, command.reason, command.{additionalParams})
    if (!Result.isOk({action}Result)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          {action}Result.error.message
        )
      )
    }

    // 6. Save changes
    const saveResult = await this.repository.update({entity})
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
```

**Export in**: `src/application/{domain}/commands/index.ts`
```typescript
export { {Action}{Entity}Command, {Action}{Entity}Handler } from './{action}-{entity}'
```

#### 2. Register Handler in Mediator

**Location**: `src/application/mediator-factory.ts`

```typescript
// Import
import {
  {Action}{Entity}Handler,
  // ... other handlers
} from '@/application/{domain}'

// Register (in createConfiguredMediator function)
mediator.registerCommandHandler('{domain}.{action}{Entity}', () => new {Action}{Entity}Handler(deps.{entity}Repository))
```

#### 3. API Route

**Location**: `src/app/api/v2/admin/{entities}/[id]/{action}/route.ts`

```typescript
/**
 * {Action} {Entity} API Route
 *
 * POST /api/v2/admin/{entities}/:id/{action} - {Action} a {entity} (admin only)
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { {Action}{Entity}Command } from '@/application/{domain}'
import {
  requireRole,
  successWithMessage,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

const bodySchema = z.object({
  reason: z.string().min(1).max(500),
  {additionalParam}: z.string().optional(),  // If needed
})

/**
 * POST /api/v2/admin/{entities}/:id/{action}
 *
 * {Action} a {entity}.
 * Requires admin role.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)
    const body = validateBody(bodySchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new {Action}{Entity}Command(
        id,
        user.id,
        body.reason,
        body.{additionalParam} ? new Date(body.{additionalParam}) : undefined  // If needed
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage(
      { {entity}Id: id },
      '{Entity} {action}ed successfully'
    )
  } catch (error) {
    return handleError(error)
  }
}
```

#### 4. React Query Hook

**Location**: `src/lib/react-query/hooks/admin-{entities}.ts`

```typescript
/**
 * {Action} a {entity}
 */
export function use{Action}{Entity}() {
  const queryClient = useQueryClient()

  return useMutation<
    { {entity}Id: string },
    Error,
    { {entity}Id: string; reason: string; {additionalParam}?: Date }
  >({
    mutationFn: async ({ {entity}Id, reason, {additionalParam} }) => {
      return fetchApi<{ {entity}Id: string }>(`/api/v2/admin/{entities}/${entityId}/{action}`, {
        method: 'POST',
        body: JSON.stringify({
          reason,
          {additionalParam}: {additionalParam}?.toISOString(),
        }),
      })
    },
    onSuccess: (data) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: admin{Entity}Keys.all })
      queryClient.invalidateQueries({ queryKey: admin{Entity}Keys.detail(data.{entity}Id) })
      queryClient.invalidateQueries({ queryKey: admin{Entity}Keys.stats() })
    },
  })
}
```

**Export in**: `src/lib/react-query/hooks/index.ts`
```typescript
export {
  // ... other exports
  use{Action}{Entity},
} from './admin-{entities}'
```

#### 5. UI Component

**Location**: `src/app/(dashboard)/admin/{entities}/page.tsx`

```typescript
// 1. Import hook
import {
  // ... other imports
  use{Action}{Entity},
} from '@/lib/react-query/hooks'

// 2. Add to actionModal type
const [actionModal, setActionModal] = useState<{
  type: 'activate' | 'deactivate' | '{action}' | 'change-role' | null
  {entity}: {Entity}SummaryDTO | null
}>({ type: null, {entity}: null })

// 3. Add hook usage
const {action}{Entity} = use{Action}{Entity}()

// 4. Add handler function
const handle{Action} = async ({entity}: {Entity}SummaryDTO, reason: string) => {
  try {
    await {action}{Entity}.mutateAsync({ {entity}Id: {entity}.id, reason })
    success('{Entity} {action}ed', `{Entity} has been {action}ed successfully`)
    setActionModal({ type: null, {entity}: null })
    setActionReason('')
  } catch (err) {
    showError('Failed to {action} {entity}', err instanceof Error ? err.message : 'An unexpected error occurred')
  }
}

// 5. Add to row actions
const rowActions: RowAction<{Entity}SummaryDTO>[] = [
  // ... other actions
  {
    id: '{action}',
    label: '{Action}',
    onClick: ({entity}) => setActionModal({ type: '{action}', {entity} }),
    hidden: ({entity}) => {entity}.status === '{action}ed' || {entity}.status !== 'active',
    variant: 'warning',  // or 'danger', 'default', etc.
  },
]

// 6. Add modal
{actionModal.type === '{action}' && actionModal.{entity} && (
  <Modal
    open={true}
    onClose={() => {
      setActionModal({ type: null, {entity}: null })
      setActionReason('')
    }}
    title="{Action} {Entity}"
  >
    <div className="space-y-4">
      <p className="text-body-md text-fg">
        Are you sure you want to {action} <strong>{actionModal.{entity}.name || actionModal.{entity}.id}</strong>?
      </p>
      <div>
        <label className="block text-body-sm font-medium text-fg mb-2">
          Reason <span className="text-status-error">*</span>
        </label>
        <textarea
          value={actionReason}
          onChange={(e) => setActionReason(e.target.value)}
          className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
          rows={3}
          placeholder="Please provide a reason for {action}..."
          required
        />
      </div>
    </div>
    <ModalFooter>
      <Button
        variant="secondary"
        onClick={() => {
          setActionModal({ type: null, {entity}: null })
          setActionReason('')
        }}
      >
        Cancel
      </Button>
      <Button
        variant="warning"  // or appropriate variant
        onClick={() => handle{Action}(actionModal.{entity}!, actionReason)}
        disabled={{action}{Entity}.isPending || !actionReason.trim()}
      >
        {{action}{Entity}.isPending ? '{Action}ing...' : '{Action} {Entity}'}
      </Button>
    </ModalFooter>
  </Modal>
)}
```

---

## Pattern 2: Create Entity with Form

This pattern is for creating new entities (e.g., disbursement, attestation).

### Step-by-Step Implementation

#### 1. Domain Layer - Command & Handler

Similar to Pattern 1, but focuses on creation:

```typescript
export class Create{Entity}Command extends BaseCommand<{Entity}DTO> {
  readonly commandType = '{domain}.create{Entity}'

  constructor(
    readonly data: {
      // Required fields
      field1: string
      field2: number
      // Optional fields
      field3?: string
    },
    readonly createdBy: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}
```

#### 2. API Route

**Location**: `src/app/api/v2/{role}/{entities}/route.ts` (POST method)

```typescript
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole(req, '{role}')
    const body = validateBody(create{Entity}Schema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new Create{Entity}Command(body, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage(result.value, '{Entity} created successfully')
  } catch (error) {
    return handleError(error)
  }
}
```

#### 3. React Query Hook

```typescript
export function useCreate{Entity}() {
  const queryClient = useQueryClient()

  return useMutation<
    {Entity}DTO,
    Error,
    Create{Entity}Data
  >({
    mutationFn: async (data) => {
      return fetchApi<{Entity}DTO>('/api/v2/{role}/{entities}', {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: {entity}Keys.all })
    },
  })
}
```

#### 4. UI Component - Create Modal

```typescript
const [showCreateModal, setShowCreateModal] = useState(false)
const [formData, setFormData] = useState<Create{Entity}Data>({
  field1: '',
  field2: 0,
  field3: '',
})

const create{Entity} = useCreate{Entity}()

const handleCreate = async () => {
  try {
    await create{Entity}.mutateAsync(formData)
    success('{Entity} created', 'The {entity} has been created successfully')
    setShowCreateModal(false)
    setFormData({ field1: '', field2: 0, field3: '' })
  } catch (err) {
    showError('Failed to create {entity}', err instanceof Error ? err.message : 'An unexpected error occurred')
  }
}

// Modal JSX
<Modal
  open={showCreateModal}
  onClose={() => setShowCreateModal(false)}
  title="Create {Entity}"
>
  <form onSubmit={(e) => { e.preventDefault(); handleCreate(); }} className="space-y-4">
    <Input
      label="Field 1"
      value={formData.field1}
      onChange={(e) => setFormData({ ...formData, field1: e.target.value })}
      required
    />
    <Input
      label="Field 2"
      type="number"
      value={formData.field2}
      onChange={(e) => setFormData({ ...formData, field2: Number(e.target.value) })}
      required
    />
    <ModalFooter>
      <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
        Cancel
      </Button>
      <Button variant="primary" type="submit" disabled={create{Entity}.isPending}>
        {create{Entity}.isPending ? 'Creating...' : 'Create {Entity}'}
      </Button>
    </ModalFooter>
  </form>
</Modal>
```

---

## Pattern 3: List/View with Filters

This pattern is for pages that display lists of entities with filtering.

### Implementation

#### 1. React Query Hook

```typescript
export interface {Entity}ListFilters {
  status?: {Entity}Status
  search?: string
  page?: number
  limit?: number
  sortBy?: 'createdAt' | 'updatedAt'
  sortOrder?: 'asc' | 'desc'
}

export function use{Entity}s(filters?: {Entity}ListFilters) {
  return useQuery<{Entity}ListResponse>({
    queryKey: {entity}Keys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()
      // Build query params from filters
      if (filters?.status) params.append('status', filters.status)
      if (filters?.search) params.append('search', filters.search)
      // ... etc
      
      return fetchApi<{Entity}ListResponse>(`/api/v2/{role}/{entities}?${params.toString()}`)
    },
    staleTime: 30 * 1000,
  })
}
```

#### 2. UI Component

```typescript
const [filters, setFilters] = useState<{Entity}ListFilters>({
  status: 'all',
  search: '',
  page: 1,
  limit: 50,
})

const { data, isLoading, error } = use{Entity}s(filters)

// Filter UI
<div className="flex gap-4">
  <Input
    placeholder="Search..."
    value={filters.search}
    onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
  />
  <select
    value={filters.status}
    onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
  >
    <option value="all">All</option>
    <option value="active">Active</option>
    {/* ... */}
  </select>
</div>

// List/Table
<DataTable
  data={data?.items ?? []}
  columns={columns}
  isLoading={isLoading}
  emptyMessage="No {entities} found"
/>
```

---

## Quick Reference Checklist

When implementing a new feature, ensure:

### Command/Handler Pattern
- [ ] Command class with proper commandType
- [ ] Handler class with proper handlesCommand
- [ ] Validation of inputs
- [ ] Domain operation call
- [ ] Repository save
- [ ] Exported in commands/index.ts
- [ ] Registered in mediator-factory.ts

### API Route Pattern
- [ ] Route file in correct location
- [ ] requireRole check
- [ ] Parameter validation (zod schema)
- [ ] Body validation (zod schema)
- [ ] Mediator.send() call
- [ ] Error handling
- [ ] Success response

### React Hook Pattern
- [ ] Hook function in appropriate hooks file
- [ ] useMutation or useQuery
- [ ] Query key invalidation on success
- [ ] Exported in hooks/index.ts

### UI Pattern
- [ ] Hook imported and used
- [ ] State management (modals, forms)
- [ ] Handler functions
- [ ] Row actions (if applicable)
- [ ] Modal components
- [ ] Error/success feedback
- [ ] Loading states

---

## Examples in Codebase

### Completed Examples
1. **Suspend User** - `src/application/user/commands/suspend-user.ts`
2. **Activate User** - `src/application/user/commands/activate-user.ts`
3. **Deactivate User** - `src/application/user/commands/deactivate-user.ts`

### To Be Implemented (Following Same Pattern)
1. **Verification Override** - Admin override verification status
2. **Create Disbursement** - Sponsor create disbursement
3. **Approve/Reject Application** - University individual actions
4. **Create Attestation** - Sponsor create attestation

---

## Testing Pattern

Each feature should have:
1. **Unit Tests** - Command/Handler tests in `__tests__/` directory
2. **E2E Tests** - Journey tests in `e2e/journeys/`
3. **Integration Tests** - API route tests

Example test structure:
```typescript
describe('{Action}{Entity}Command', () => {
  it('should {action} {entity} successfully', async () => {
    // Arrange
    // Act
    // Assert
  })
})
```

---

**Last Updated**: 2025-01-XX
**Maintained By**: Development Team

