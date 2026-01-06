/**
 * Entity Base Class
 *
 * Entities have identity that persists over time.
 * Two entities are equal if they have the same ID, regardless of other attributes.
 */

/**
 * Unique identifier interface - can be string UUID or branded type
 */
export interface UniqueId {
  readonly value: string
  equals(other: UniqueId): boolean
  toString(): string
}

/**
 * Simple UUID-based identifier
 */
export class EntityId implements UniqueId {
  private readonly _value: string

  constructor(value?: string) {
    this._value = value ?? crypto.randomUUID()
  }

  get value(): string {
    return this._value
  }

  equals(other: UniqueId): boolean {
    return this._value === other.value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }

  static generate(): EntityId {
    return new EntityId()
  }

  static fromString(value: string): EntityId {
    return new EntityId(value)
  }
}

/**
 * Entity base class with identity
 */
export abstract class Entity<TId extends UniqueId = EntityId> {
  protected readonly _id: TId

  constructor(id: TId) {
    this._id = id
  }

  get id(): TId {
    return this._id
  }

  /**
   * Entities are equal if they have the same ID
   */
  equals(other: Entity<TId> | null | undefined): boolean {
    if (other === null || other === undefined) {
      return false
    }

    if (!(other instanceof Entity)) {
      return false
    }

    return this._id.equals(other._id)
  }
}
