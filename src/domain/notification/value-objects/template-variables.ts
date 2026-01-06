/**
 * TemplateVariables Value Object
 *
 * Key-value pairs for template interpolation.
 * Validates variable names and provides safe access.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type TemplateVariableValue = string | number | boolean | null

export interface TemplateVariablesData {
  [key: string]: TemplateVariableValue
}

const MAX_VARIABLES = 50
const MAX_KEY_LENGTH = 64
const MAX_VALUE_LENGTH = 10000

export class TemplateVariables {
  private readonly _variables: Map<string, TemplateVariableValue>

  private constructor(variables: Map<string, TemplateVariableValue>) {
    this._variables = variables
  }

  get size(): number {
    return this._variables.size
  }

  get isEmpty(): boolean {
    return this._variables.size === 0
  }

  get(key: string): TemplateVariableValue | undefined {
    return this._variables.get(key)
  }

  has(key: string): boolean {
    return this._variables.has(key)
  }

  keys(): string[] {
    return Array.from(this._variables.keys())
  }

  values(): TemplateVariableValue[] {
    return Array.from(this._variables.values())
  }

  entries(): [string, TemplateVariableValue][] {
    return Array.from(this._variables.entries())
  }

  toObject(): TemplateVariablesData {
    const obj: TemplateVariablesData = {}
    for (const [key, value] of this._variables) {
      obj[key] = value
    }
    return obj
  }

  static create(data: TemplateVariablesData): Result<TemplateVariables, ValidationError> {
    if (!data || typeof data !== 'object') {
      return Result.fail(new ValidationError('Variables must be an object', 'variables'))
    }

    const entries = Object.entries(data)

    if (entries.length > MAX_VARIABLES) {
      return Result.fail(
        new ValidationError(`Maximum ${MAX_VARIABLES} variables allowed`, 'variables')
      )
    }

    const variables = new Map<string, TemplateVariableValue>()

    for (const [key, value] of entries) {
      // Validate key
      if (!key || typeof key !== 'string') {
        return Result.fail(new ValidationError('Variable key must be a non-empty string', key))
      }

      if (key.length > MAX_KEY_LENGTH) {
        return Result.fail(
          new ValidationError(`Variable key "${key}" exceeds ${MAX_KEY_LENGTH} characters`, key)
        )
      }

      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) {
        return Result.fail(
          new ValidationError(
            `Variable key "${key}" must start with a letter or underscore and contain only alphanumeric characters and underscores`,
            key
          )
        )
      }

      // Validate value
      if (value !== null && !['string', 'number', 'boolean'].includes(typeof value)) {
        return Result.fail(
          new ValidationError(
            `Variable "${key}" has invalid type. Must be string, number, boolean, or null`,
            key
          )
        )
      }

      if (typeof value === 'string' && value.length > MAX_VALUE_LENGTH) {
        return Result.fail(
          new ValidationError(
            `Variable "${key}" value exceeds ${MAX_VALUE_LENGTH} characters`,
            key
          )
        )
      }

      variables.set(key, value)
    }

    return Result.ok(new TemplateVariables(variables))
  }

  static empty(): TemplateVariables {
    return new TemplateVariables(new Map())
  }

  static fromObject(data: TemplateVariablesData): TemplateVariables {
    const variables = new Map<string, TemplateVariableValue>()
    for (const [key, value] of Object.entries(data)) {
      variables.set(key, value)
    }
    return new TemplateVariables(variables)
  }

  merge(other: TemplateVariables): TemplateVariables {
    const merged = new Map(this._variables)
    for (const [key, value] of other._variables) {
      merged.set(key, value)
    }
    return new TemplateVariables(merged)
  }

  with(key: string, value: TemplateVariableValue): TemplateVariables {
    const newVariables = new Map(this._variables)
    newVariables.set(key, value)
    return new TemplateVariables(newVariables)
  }

  without(key: string): TemplateVariables {
    const newVariables = new Map(this._variables)
    newVariables.delete(key)
    return new TemplateVariables(newVariables)
  }

  equals(other: TemplateVariables): boolean {
    if (this._variables.size !== other._variables.size) {
      return false
    }

    for (const [key, value] of this._variables) {
      if (other._variables.get(key) !== value) {
        return false
      }
    }

    return true
  }

  toJSON(): TemplateVariablesData {
    return this.toObject()
  }
}
