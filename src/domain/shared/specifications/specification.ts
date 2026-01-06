/**
 * Specification Pattern
 *
 * The Specification pattern encapsulates business rules and domain logic
 * into reusable, composable units. This allows for complex query logic
 * to be expressed declaratively and combined using boolean operators.
 *
 * Key benefits:
 * - Encapsulates business rules in domain layer
 * - Promotes reusability and testability
 * - Enables complex queries through composition
 * - Keeps domain logic out of repositories and services
 */

/**
 * Base interface for all specifications
 *
 * @template T - The type of entity/object this specification validates
 */
export interface ISpecification<T> {
  /**
   * Check if the candidate satisfies this specification
   */
  isSatisfiedBy(candidate: T): boolean

  /**
   * Combine with another specification using AND logic
   */
  and(other: ISpecification<T>): ISpecification<T>

  /**
   * Combine with another specification using OR logic
   */
  or(other: ISpecification<T>): ISpecification<T>

  /**
   * Negate this specification
   */
  not(): ISpecification<T>
}

/**
 * Abstract base class for specifications with composition support
 *
 * Provides default implementations of and(), or(), and not() combinators.
 * Concrete specifications should extend this class and implement isSatisfiedBy().
 */
export abstract class CompositeSpecification<T> implements ISpecification<T> {
  /**
   * Check if the candidate satisfies this specification
   * Must be implemented by concrete specifications
   */
  abstract isSatisfiedBy(candidate: T): boolean

  /**
   * Combine with another specification using AND logic
   * Both specifications must be satisfied
   */
  and(other: ISpecification<T>): ISpecification<T> {
    return new AndSpecification(this, other)
  }

  /**
   * Combine with another specification using OR logic
   * At least one specification must be satisfied
   */
  or(other: ISpecification<T>): ISpecification<T> {
    return new OrSpecification(this, other)
  }

  /**
   * Negate this specification
   * Satisfied when the original is not satisfied
   */
  not(): ISpecification<T> {
    return new NotSpecification(this)
  }
}

/**
 * AND specification combinator
 * Satisfied when both left and right specifications are satisfied
 */
class AndSpecification<T> extends CompositeSpecification<T> {
  constructor(
    private readonly left: ISpecification<T>,
    private readonly right: ISpecification<T>
  ) {
    super()
  }

  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) && this.right.isSatisfiedBy(candidate)
  }
}

/**
 * OR specification combinator
 * Satisfied when at least one of left or right specifications is satisfied
 */
class OrSpecification<T> extends CompositeSpecification<T> {
  constructor(
    private readonly left: ISpecification<T>,
    private readonly right: ISpecification<T>
  ) {
    super()
  }

  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) || this.right.isSatisfiedBy(candidate)
  }
}

/**
 * NOT specification combinator
 * Satisfied when the wrapped specification is not satisfied
 */
class NotSpecification<T> extends CompositeSpecification<T> {
  constructor(private readonly spec: ISpecification<T>) {
    super()
  }

  isSatisfiedBy(candidate: T): boolean {
    return !this.spec.isSatisfiedBy(candidate)
  }
}

/**
 * Helper function to filter a collection using a specification
 */
export function filterBySpec<T>(items: T[], spec: ISpecification<T>): T[] {
  return items.filter((item) => spec.isSatisfiedBy(item))
}

/**
 * Helper function to find first item matching a specification
 */
export function findBySpec<T>(items: T[], spec: ISpecification<T>): T | undefined {
  return items.find((item) => spec.isSatisfiedBy(item))
}

/**
 * Helper function to check if any item matches a specification
 */
export function someBySpec<T>(items: T[], spec: ISpecification<T>): boolean {
  return items.some((item) => spec.isSatisfiedBy(item))
}

/**
 * Helper function to check if all items match a specification
 */
export function everyBySpec<T>(items: T[], spec: ISpecification<T>): boolean {
  return items.every((item) => spec.isSatisfiedBy(item))
}

/**
 * Helper function to count items matching a specification
 */
export function countBySpec<T>(items: T[], spec: ISpecification<T>): number {
  return items.filter((item) => spec.isSatisfiedBy(item)).length
}
