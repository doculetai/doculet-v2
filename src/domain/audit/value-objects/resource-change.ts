/**
 * ResourceChange Value Object
 *
 * Captures before/after state of a resource change with automatic redaction
 * of sensitive fields.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type ChangeData = Record<string, unknown>

interface ResourceChangeProps {
  oldData?: ChangeData | null
  newData?: ChangeData | null
  changedFields?: string[]
  sensitiveFields?: string[]
}

const REDACTED_VALUE = '[REDACTED]'

export class ResourceChange {
  private readonly _oldData: ChangeData | null
  private readonly _newData: ChangeData | null
  private readonly _changedFields: string[]
  private readonly _sensitiveFields: string[]

  private constructor(props: {
    oldData: ChangeData | null
    newData: ChangeData | null
    changedFields: string[]
    sensitiveFields: string[]
  }) {
    this._oldData = props.oldData
    this._newData = props.newData
    this._changedFields = props.changedFields
    this._sensitiveFields = props.sensitiveFields
  }

  get oldData(): ChangeData | null {
    return this._oldData
  }

  get newData(): ChangeData | null {
    return this._newData
  }

  get changedFields(): string[] {
    return [...this._changedFields]
  }

  get sensitiveFields(): string[] {
    return [...this._sensitiveFields]
  }

  get hasOldData(): boolean {
    return this._oldData !== null
  }

  get hasNewData(): boolean {
    return this._newData !== null
  }

  get isCreation(): boolean {
    return this._oldData === null && this._newData !== null
  }

  get isDeletion(): boolean {
    return this._oldData !== null && this._newData === null
  }

  get isUpdate(): boolean {
    return this._oldData !== null && this._newData !== null
  }

  /**
   * Get old data with sensitive fields redacted
   */
  getRedactedOldData(): ChangeData | null {
    return this.redactData(this._oldData)
  }

  /**
   * Get new data with sensitive fields redacted
   */
  getRedactedNewData(): ChangeData | null {
    return this.redactData(this._newData)
  }

  private redactData(data: ChangeData | null): ChangeData | null {
    if (data === null) return null

    const redacted: ChangeData = {}
    for (const [key, value] of Object.entries(data)) {
      if (this._sensitiveFields.includes(key)) {
        redacted[key] = REDACTED_VALUE
      } else if (typeof value === 'object' && value !== null) {
        // Recursively redact nested objects
        redacted[key] = this.redactNestedObject(value as ChangeData)
      } else {
        redacted[key] = value
      }
    }
    return redacted
  }

  private redactNestedObject(obj: ChangeData): ChangeData {
    const redacted: ChangeData = {}
    for (const [key, value] of Object.entries(obj)) {
      if (this._sensitiveFields.includes(key)) {
        redacted[key] = REDACTED_VALUE
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        redacted[key] = this.redactNestedObject(value as ChangeData)
      } else {
        redacted[key] = value
      }
    }
    return redacted
  }

  /**
   * Get a diff of changed fields with before/after values (redacted)
   */
  getDiff(): Array<{ field: string; oldValue: unknown; newValue: unknown }> {
    const diff: Array<{ field: string; oldValue: unknown; newValue: unknown }> = []

    for (const field of this._changedFields) {
      const oldValue = this._oldData?.[field]
      const newValue = this._newData?.[field]
      const isRedacted = this._sensitiveFields.includes(field)

      diff.push({
        field,
        oldValue: isRedacted ? REDACTED_VALUE : oldValue,
        newValue: isRedacted ? REDACTED_VALUE : newValue,
      })
    }

    return diff
  }

  static create(props: ResourceChangeProps): Result<ResourceChange, ValidationError> {
    const changedFields = props.changedFields ?? ResourceChange.computeChangedFields(
      props.oldData ?? null,
      props.newData ?? null
    )

    return Result.ok(
      new ResourceChange({
        oldData: props.oldData ?? null,
        newData: props.newData ?? null,
        changedFields,
        sensitiveFields: props.sensitiveFields ?? [],
      })
    )
  }

  static empty(): ResourceChange {
    return new ResourceChange({
      oldData: null,
      newData: null,
      changedFields: [],
      sensitiveFields: [],
    })
  }

  static forCreation(newData: ChangeData, sensitiveFields: string[] = []): ResourceChange {
    return new ResourceChange({
      oldData: null,
      newData,
      changedFields: Object.keys(newData),
      sensitiveFields,
    })
  }

  static forDeletion(oldData: ChangeData, sensitiveFields: string[] = []): ResourceChange {
    return new ResourceChange({
      oldData,
      newData: null,
      changedFields: Object.keys(oldData),
      sensitiveFields,
    })
  }

  static forUpdate(
    oldData: ChangeData,
    newData: ChangeData,
    sensitiveFields: string[] = []
  ): ResourceChange {
    const changedFields = ResourceChange.computeChangedFields(oldData, newData)
    return new ResourceChange({
      oldData,
      newData,
      changedFields,
      sensitiveFields,
    })
  }

  private static computeChangedFields(
    oldData: ChangeData | null,
    newData: ChangeData | null
  ): string[] {
    const changedFields: string[] = []
    const allKeys = new Set([
      ...Object.keys(oldData ?? {}),
      ...Object.keys(newData ?? {}),
    ])

    for (const key of allKeys) {
      const oldValue = oldData?.[key]
      const newValue = newData?.[key]

      if (!ResourceChange.deepEqual(oldValue, newValue)) {
        changedFields.push(key)
      }
    }

    return changedFields
  }

  private static deepEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true
    if (a === null || b === null) return false
    if (typeof a !== typeof b) return false

    if (typeof a === 'object') {
      const aObj = a as Record<string, unknown>
      const bObj = b as Record<string, unknown>
      const aKeys = Object.keys(aObj)
      const bKeys = Object.keys(bObj)

      if (aKeys.length !== bKeys.length) return false

      for (const key of aKeys) {
        if (!ResourceChange.deepEqual(aObj[key], bObj[key])) {
          return false
        }
      }
      return true
    }

    return false
  }

  toJSON(): Record<string, unknown> {
    return {
      oldData: this.getRedactedOldData(),
      newData: this.getRedactedNewData(),
      changedFields: this._changedFields,
    }
  }
}
