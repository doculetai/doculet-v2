# Implementation Templates

Quick copy-paste templates for common patterns.

## Template 1: Admin Action Command

```typescript
// src/application/{domain}/commands/{action}-{entity}.ts
import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { {Entity}Id } from '@/domain/shared/value-objects/{entity}-id'
import type { I{Entity}Repository } from '@/domain/{domain}/repositories'

export class {Action}{Entity}Command extends BaseCommand<void> {
  readonly commandType = '{domain}.{action}{Entity}'
  constructor(
    readonly {entity}Id: string,
    readonly {action}edBy: string,
    readonly reason: string,
    correlationId?: string
  ) { super(correlationId) }
}

export class {Action}{Entity}Handler implements ICommandHandler<{Action}{Entity}Command, void> {
  readonly handlesCommand = '{domain}.{action}{Entity}'
  constructor(private readonly repository: I{Entity}Repository) {}
  
  async execute(command: {Action}{Entity}Command): Promise<Result<void, ApplicationError>> {
    const {entity}IdResult = {Entity}Id.create(command.{entity}Id)
    if (!Result.isOk({entity}IdResult)) {
      return Result.fail(new ApplicationError(AppErrorCodes.APP_VALIDATION_ERROR, 'Invalid ID'))
    }
    
    const {entity}Result = await this.repository.findById({entity}IdResult.value)
    if (!Result.isOk({entity}Result)) {
      return Result.fail(new ApplicationError(AppErrorCodes.HANDLER_NOT_FOUND, 'Not found'))
    }
    
    const {action}Result = {entity}Result.value.{action}(command.{action}edBy, command.reason)
    if (!Result.isOk({action}Result)) {
      return Result.fail(new ApplicationError(AppErrorCodes.CONFLICT, {action}Result.error.message))
    }
    
    const saveResult = await this.repository.update({entity}Result.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(new ApplicationError(AppErrorCodes.PERSISTENCE_ERROR, saveResult.error.message))
    }
    
    return Result.ok(undefined)
  }
}
```

## Template 2: API Route

```typescript
// src/app/api/v2/admin/{entities}/[id]/{action}/route.ts
import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { {Action}{Entity}Command } from '@/application/{domain}'
import { requireRole, successWithMessage, handleError, validateParams, validateBody, uuidSchema } from '../../../../_shared'

const paramsSchema = z.object({ id: uuidSchema })
const bodySchema = z.object({ reason: z.string().min(1).max(500) })

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)
    const body = validateBody(bodySchema, await req.json())
    
    const mediator = await getMediator()
    const result = await mediator.send(new {Action}{Entity}Command(id, user.id, body.reason))
    
    if (Result.isErr(result)) return handleError(result.error)
    return successWithMessage({ {entity}Id: id }, '{Entity} {action}ed successfully')
  } catch (error) {
    return handleError(error)
  }
}
```

## Template 3: React Hook

```typescript
// src/lib/react-query/hooks/admin-{entities}.ts
export function use{Action}{Entity}() {
  const queryClient = useQueryClient()
  return useMutation<{ {entity}Id: string }, Error, { {entity}Id: string; reason: string }>({
    mutationFn: async ({ {entity}Id, reason }) => {
      return fetchApi<{ {entity}Id: string }>(`/api/v2/admin/{entities}/${entityId}/{action}`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: admin{Entity}Keys.all })
      queryClient.invalidateQueries({ queryKey: admin{Entity}Keys.detail(data.{entity}Id) })
    },
  })
}
```

## Template 4: UI Modal

```typescript
// In page component
const [actionModal, setActionModal] = useState<{ type: '{action}' | null; {entity}: {Entity}DTO | null }>({ type: null, {entity}: null })
const [actionReason, setActionReason] = useState('')
const {action}{Entity} = use{Action}{Entity}()

const handle{Action} = async ({entity}: {Entity}DTO, reason: string) => {
  try {
    await {action}{Entity}.mutateAsync({ {entity}Id: {entity}.id, reason })
    success('{Entity} {action}ed', 'Success message')
    setActionModal({ type: null, {entity}: null })
    setActionReason('')
  } catch (err) {
    showError('Failed', err instanceof Error ? err.message : 'Error occurred')
  }
}

// In JSX
{actionModal.type === '{action}' && actionModal.{entity} && (
  <Modal open={true} onClose={() => { setActionModal({ type: null, {entity}: null }); setActionReason('') }} title="{Action} {Entity}">
    <div className="space-y-4">
      <p>Are you sure you want to {action} <strong>{actionModal.{entity}.name}</strong>?</p>
      <div>
        <label>Reason <span className="text-status-error">*</span></label>
        <textarea value={actionReason} onChange={(e) => setActionReason(e.target.value)} rows={3} required />
      </div>
    </div>
    <ModalFooter>
      <Button variant="secondary" onClick={() => { setActionModal({ type: null, {entity}: null }); setActionReason('') }}>Cancel</Button>
      <Button variant="warning" onClick={() => handle{Action}(actionModal.{entity}!, actionReason)} disabled={{action}{Entity}.isPending || !actionReason.trim()}>
        {{action}{Entity}.isPending ? '{Action}ing...' : '{Action} {Entity}'}
      </Button>
    </ModalFooter>
  </Modal>
)}
```

