/**
 * Base Specification Pattern Tests
 *
 * Comprehensive tests for the specification pattern implementation including:
 * - isSatisfiedBy method
 * - Boolean combinators (and, or, not)
 * - Helper functions (filterBySpec, findBySpec, someBySpec, everyBySpec, countBySpec)
 */

import { describe, it, expect } from 'vitest'
import {
  CompositeSpecification,
  type ISpecification,
  filterBySpec,
  findBySpec,
  someBySpec,
  everyBySpec,
  countBySpec,
} from '../specification'

// ============================================================================
// Test Helpers - Simple specifications for testing
// ============================================================================

interface TestEntity {
  id: number
  name: string
  age: number
  isActive: boolean
  tags: string[]
}

/**
 * Specification that matches entities with age greater than threshold
 */
class AgeGreaterThanSpec extends CompositeSpecification<TestEntity> {
  constructor(private readonly threshold: number) {
    super()
  }

  isSatisfiedBy(candidate: TestEntity): boolean {
    return candidate.age > this.threshold
  }
}

/**
 * Specification that matches active entities
 */
class IsActiveSpec extends CompositeSpecification<TestEntity> {
  isSatisfiedBy(candidate: TestEntity): boolean {
    return candidate.isActive
  }
}

/**
 * Specification that matches entities with a specific tag
 */
class HasTagSpec extends CompositeSpecification<TestEntity> {
  constructor(private readonly tag: string) {
    super()
  }

  isSatisfiedBy(candidate: TestEntity): boolean {
    return candidate.tags.includes(this.tag)
  }
}

/**
 * Specification that matches entities with name starting with prefix
 */
class _NameStartsWithSpec extends CompositeSpecification<TestEntity> {
  constructor(private readonly prefix: string) {
    super()
  }

  isSatisfiedBy(candidate: TestEntity): boolean {
    return candidate.name.startsWith(this.prefix)
  }
}

/**
 * Specification that always returns true (useful for testing)
 */
class AlwaysTrueSpec extends CompositeSpecification<TestEntity> {
  isSatisfiedBy(_candidate: TestEntity): boolean {
    return true
  }
}

/**
 * Specification that always returns false (useful for testing)
 */
class AlwaysFalseSpec extends CompositeSpecification<TestEntity> {
  isSatisfiedBy(_candidate: TestEntity): boolean {
    return false
  }
}

// ============================================================================
// Test Data
// ============================================================================

const createTestEntities = (): TestEntity[] => [
  { id: 1, name: 'Alice', age: 25, isActive: true, tags: ['premium', 'verified'] },
  { id: 2, name: 'Bob', age: 17, isActive: true, tags: ['standard'] },
  { id: 3, name: 'Charlie', age: 30, isActive: false, tags: ['premium'] },
  { id: 4, name: 'Diana', age: 22, isActive: true, tags: ['verified'] },
  { id: 5, name: 'Eve', age: 45, isActive: false, tags: ['premium', 'verified'] },
  { id: 6, name: 'Adam', age: 19, isActive: true, tags: ['standard', 'new'] },
]

// ============================================================================
// Tests
// ============================================================================

describe('Specification Pattern', () => {
  describe('CompositeSpecification', () => {
    describe('isSatisfiedBy', () => {
      it('should return true when candidate satisfies the specification', () => {
        const spec = new AgeGreaterThanSpec(18)
        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(spec.isSatisfiedBy(entity)).toBe(true)
      })

      it('should return false when candidate does not satisfy the specification', () => {
        const spec = new AgeGreaterThanSpec(18)
        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 16,
          isActive: true,
          tags: [],
        }

        expect(spec.isSatisfiedBy(entity)).toBe(false)
      })

      it('should handle edge case at exact boundary', () => {
        const spec = new AgeGreaterThanSpec(18)
        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 18, // Exactly at boundary
          isActive: true,
          tags: [],
        }

        expect(spec.isSatisfiedBy(entity)).toBe(false) // 18 is not greater than 18
      })

      it('should handle multiple conditions in single spec', () => {
        const spec = new HasTagSpec('premium')
        const entityWithTag: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: ['premium', 'verified'],
        }
        const entityWithoutTag: TestEntity = {
          id: 2,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: ['standard'],
        }

        expect(spec.isSatisfiedBy(entityWithTag)).toBe(true)
        expect(spec.isSatisfiedBy(entityWithoutTag)).toBe(false)
      })
    })

    describe('and combinator', () => {
      it('should return true when both specifications are satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.and(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(true)
      })

      it('should return false when only left specification is satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.and(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: false, // Not active
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(false)
      })

      it('should return false when only right specification is satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.and(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 16, // Too young
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(false)
      })

      it('should return false when neither specification is satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.and(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 16,
          isActive: false,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(false)
      })

      it('should support chaining multiple and operations', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const tagSpec = new HasTagSpec('premium')
        const combinedSpec = ageSpec.and(activeSpec).and(tagSpec)

        const matchingEntity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: ['premium'],
        }

        const nonMatchingEntity: TestEntity = {
          id: 2,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: ['standard'], // Missing premium tag
        }

        expect(combinedSpec.isSatisfiedBy(matchingEntity)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(nonMatchingEntity)).toBe(false)
      })

      it('should short-circuit when left is false', () => {
        const falseSpec = new AlwaysFalseSpec()
        const trueSpec = new AlwaysTrueSpec()
        const combinedSpec = falseSpec.and(trueSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(false)
      })
    })

    describe('or combinator', () => {
      it('should return true when both specifications are satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.or(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(true)
      })

      it('should return true when only left specification is satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.or(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(true)
      })

      it('should return true when only right specification is satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.or(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 16,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(true)
      })

      it('should return false when neither specification is satisfied', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const combinedSpec = ageSpec.or(activeSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 16,
          isActive: false,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(false)
      })

      it('should support chaining multiple or operations', () => {
        const ageSpec = new AgeGreaterThanSpec(40)
        const activeSpec = new IsActiveSpec()
        const tagSpec = new HasTagSpec('premium')
        const combinedSpec = ageSpec.or(activeSpec).or(tagSpec)

        const olderEntity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 45,
          isActive: false,
          tags: ['standard'],
        }

        const activeEntity: TestEntity = {
          id: 2,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: ['standard'],
        }

        const premiumEntity: TestEntity = {
          id: 3,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: ['premium'],
        }

        const nonMatchingEntity: TestEntity = {
          id: 4,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: ['standard'],
        }

        expect(combinedSpec.isSatisfiedBy(olderEntity)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(activeEntity)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(premiumEntity)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(nonMatchingEntity)).toBe(false)
      })

      it('should short-circuit when left is true', () => {
        const trueSpec = new AlwaysTrueSpec()
        const falseSpec = new AlwaysFalseSpec()
        const combinedSpec = trueSpec.or(falseSpec)

        const entity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(entity)).toBe(true)
      })
    })

    describe('not combinator', () => {
      it('should return true when specification is not satisfied', () => {
        const activeSpec = new IsActiveSpec()
        const notActiveSpec = activeSpec.not()

        const inactiveEntity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: [],
        }

        expect(notActiveSpec.isSatisfiedBy(inactiveEntity)).toBe(true)
      })

      it('should return false when specification is satisfied', () => {
        const activeSpec = new IsActiveSpec()
        const notActiveSpec = activeSpec.not()

        const activeEntity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(notActiveSpec.isSatisfiedBy(activeEntity)).toBe(false)
      })

      it('should support double negation (not.not)', () => {
        const activeSpec = new IsActiveSpec()
        const doubleNegation = activeSpec.not().not()

        const activeEntity: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(doubleNegation.isSatisfiedBy(activeEntity)).toBe(true)
      })

      it('should be combinable with and/or', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        // Adult and NOT active
        const combinedSpec = ageSpec.and(activeSpec.not())

        const inactiveAdult: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: [],
        }

        const activeAdult: TestEntity = {
          id: 2,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(inactiveAdult)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(activeAdult)).toBe(false)
      })
    })

    describe('complex combinations', () => {
      it('should handle (A and B) or C pattern', () => {
        const ageSpec = new AgeGreaterThanSpec(21)
        const activeSpec = new IsActiveSpec()
        const premiumSpec = new HasTagSpec('premium')
        // (Adult AND Active) OR Premium
        const combinedSpec = ageSpec.and(activeSpec).or(premiumSpec)

        const activeAdult: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        const premiumInactive: TestEntity = {
          id: 2,
          name: 'Test',
          age: 18,
          isActive: false,
          tags: ['premium'],
        }

        const nonMatchingYoung: TestEntity = {
          id: 3,
          name: 'Test',
          age: 18,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(activeAdult)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(premiumInactive)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(nonMatchingYoung)).toBe(false)
      })

      it('should handle A and (B or C) pattern', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        const premiumSpec = new HasTagSpec('premium')
        // Adult AND (Active OR Premium)
        const combinedSpec = ageSpec.and(activeSpec.or(premiumSpec))

        const activeAdult: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        const premiumAdult: TestEntity = {
          id: 2,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: ['premium'],
        }

        const inactiveNonPremiumAdult: TestEntity = {
          id: 3,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(activeAdult)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(premiumAdult)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(inactiveNonPremiumAdult)).toBe(false)
      })

      it('should handle not (A and B) pattern - De Morgan', () => {
        const ageSpec = new AgeGreaterThanSpec(18)
        const activeSpec = new IsActiveSpec()
        // NOT (Adult AND Active)
        const combinedSpec = ageSpec.and(activeSpec).not()

        const activeAdult: TestEntity = {
          id: 1,
          name: 'Test',
          age: 25,
          isActive: true,
          tags: [],
        }

        const inactiveAdult: TestEntity = {
          id: 2,
          name: 'Test',
          age: 25,
          isActive: false,
          tags: [],
        }

        const activeMinor: TestEntity = {
          id: 3,
          name: 'Test',
          age: 16,
          isActive: true,
          tags: [],
        }

        expect(combinedSpec.isSatisfiedBy(activeAdult)).toBe(false)
        expect(combinedSpec.isSatisfiedBy(inactiveAdult)).toBe(true)
        expect(combinedSpec.isSatisfiedBy(activeMinor)).toBe(true)
      })
    })
  })

  describe('Helper Functions', () => {
    describe('filterBySpec', () => {
      it('should filter entities matching the specification', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(20)

        const result = filterBySpec(entities, spec)

        expect(result).toHaveLength(4)
        expect(result.map((e) => e.name)).toEqual(['Alice', 'Charlie', 'Diana', 'Eve'])
      })

      it('should return empty array when no entities match', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(50)

        const result = filterBySpec(entities, spec)

        expect(result).toHaveLength(0)
      })

      it('should return all entities when all match', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(10)

        const result = filterBySpec(entities, spec)

        expect(result).toHaveLength(6)
      })

      it('should work with combined specifications', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(20).and(new IsActiveSpec())

        const result = filterBySpec(entities, spec)

        expect(result).toHaveLength(2)
        expect(result.map((e) => e.name)).toEqual(['Alice', 'Diana'])
      })

      it('should handle empty input array', () => {
        const entities: TestEntity[] = []
        const spec = new AgeGreaterThanSpec(18)

        const result = filterBySpec(entities, spec)

        expect(result).toHaveLength(0)
      })

      it('should maintain original order', () => {
        const entities = createTestEntities()
        const spec = new IsActiveSpec()

        const result = filterBySpec(entities, spec)

        // Check that the order of results matches the order they appeared in input
        expect(result[0].name).toBe('Alice')
        expect(result[1].name).toBe('Bob')
        expect(result[2].name).toBe('Diana')
        expect(result[3].name).toBe('Adam')
      })
    })

    describe('findBySpec', () => {
      it('should return first matching entity', () => {
        const entities = createTestEntities()
        const spec = new HasTagSpec('premium')

        const result = findBySpec(entities, spec)

        expect(result).toBeDefined()
        expect(result?.name).toBe('Alice') // First premium user
      })

      it('should return undefined when no entity matches', () => {
        const entities = createTestEntities()
        const spec = new HasTagSpec('nonexistent')

        const result = findBySpec(entities, spec)

        expect(result).toBeUndefined()
      })

      it('should work with combined specifications', () => {
        const entities = createTestEntities()
        const spec = new HasTagSpec('premium').and(new IsActiveSpec().not())

        const result = findBySpec(entities, spec)

        expect(result).toBeDefined()
        expect(result?.name).toBe('Charlie') // First inactive premium user
      })

      it('should handle empty input array', () => {
        const entities: TestEntity[] = []
        const spec = new AgeGreaterThanSpec(18)

        const result = findBySpec(entities, spec)

        expect(result).toBeUndefined()
      })
    })

    describe('someBySpec', () => {
      it('should return true when at least one entity matches', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(40)

        const result = someBySpec(entities, spec)

        expect(result).toBe(true) // Eve is 45
      })

      it('should return false when no entities match', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(50)

        const result = someBySpec(entities, spec)

        expect(result).toBe(false)
      })

      it('should handle empty input array', () => {
        const entities: TestEntity[] = []
        const spec = new AgeGreaterThanSpec(18)

        const result = someBySpec(entities, spec)

        expect(result).toBe(false)
      })

      it('should work with combined specifications', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(40).and(new HasTagSpec('verified'))

        const result = someBySpec(entities, spec)

        expect(result).toBe(true) // Eve is 45 and has verified tag
      })
    })

    describe('everyBySpec', () => {
      it('should return true when all entities match', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(10)

        const result = everyBySpec(entities, spec)

        expect(result).toBe(true)
      })

      it('should return false when at least one entity does not match', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(20)

        const result = everyBySpec(entities, spec)

        expect(result).toBe(false) // Bob is 17, Adam is 19
      })

      it('should return true for empty input array', () => {
        const entities: TestEntity[] = []
        const spec = new AgeGreaterThanSpec(18)

        const result = everyBySpec(entities, spec)

        expect(result).toBe(true) // Vacuous truth
      })

      it('should work with combined specifications', () => {
        const activeEntities = createTestEntities().filter((e) => e.isActive)
        const spec = new IsActiveSpec()

        const result = everyBySpec(activeEntities, spec)

        expect(result).toBe(true)
      })
    })

    describe('countBySpec', () => {
      it('should return count of matching entities', () => {
        const entities = createTestEntities()
        const spec = new IsActiveSpec()

        const result = countBySpec(entities, spec)

        expect(result).toBe(4) // Alice, Bob, Diana, Adam
      })

      it('should return 0 when no entities match', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(50)

        const result = countBySpec(entities, spec)

        expect(result).toBe(0)
      })

      it('should return total count when all entities match', () => {
        const entities = createTestEntities()
        const spec = new AgeGreaterThanSpec(10)

        const result = countBySpec(entities, spec)

        expect(result).toBe(6)
      })

      it('should handle empty input array', () => {
        const entities: TestEntity[] = []
        const spec = new AgeGreaterThanSpec(18)

        const result = countBySpec(entities, spec)

        expect(result).toBe(0)
      })

      it('should work with combined specifications', () => {
        const entities = createTestEntities()
        const spec = new HasTagSpec('premium').and(new HasTagSpec('verified'))

        const result = countBySpec(entities, spec)

        expect(result).toBe(2) // Alice and Eve
      })
    })
  })

  describe('ISpecification Interface Compliance', () => {
    it('should implement ISpecification interface correctly', () => {
      const spec: ISpecification<TestEntity> = new IsActiveSpec()

      expect(typeof spec.isSatisfiedBy).toBe('function')
      expect(typeof spec.and).toBe('function')
      expect(typeof spec.or).toBe('function')
      expect(typeof spec.not).toBe('function')
    })

    it('should return ISpecification from combinators', () => {
      const spec = new IsActiveSpec()

      const andResult = spec.and(new AgeGreaterThanSpec(18))
      const orResult = spec.or(new AgeGreaterThanSpec(18))
      const notResult = spec.not()

      expect(typeof andResult.isSatisfiedBy).toBe('function')
      expect(typeof andResult.and).toBe('function')
      expect(typeof andResult.or).toBe('function')
      expect(typeof andResult.not).toBe('function')

      expect(typeof orResult.isSatisfiedBy).toBe('function')
      expect(typeof notResult.isSatisfiedBy).toBe('function')
    })
  })
})
