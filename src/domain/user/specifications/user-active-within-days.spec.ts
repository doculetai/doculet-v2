/**
 * UserActiveWithinDaysSpec
 *
 * Specification for identifying users who have been active within a specified number of days.
 * Activity is determined by the lastLoginAt timestamp.
 */

import { CompositeSpecification } from '@/domain/shared/specifications'
import type { User } from '../aggregates/user'

/**
 * Matches users who have been active within the specified number of days
 *
 * A user is considered active if:
 * - They have logged in within the specified number of days
 * - OR they were created within the specified number of days (for new users who haven't logged in yet)
 */
export class UserActiveWithinDaysSpec extends CompositeSpecification<User> {
  /**
   * @param days - Number of days to check for activity
   * @param includeNewUsers - Whether to consider newly created users as active (default: true)
   * @param referenceDate - Reference date for calculating activity (default: now)
   */
  constructor(
    private readonly days: number,
    private readonly includeNewUsers: boolean = true,
    private readonly referenceDate: Date = new Date()
  ) {
    super()
    if (days < 0) {
      throw new Error('Days must be a non-negative number')
    }
  }

  isSatisfiedBy(candidate: User): boolean {
    const cutoffDate = new Date(this.referenceDate.getTime() - this.days * 24 * 60 * 60 * 1000)

    // Check last login
    if (candidate.lastLoginAt && candidate.lastLoginAt >= cutoffDate) {
      return true
    }

    // For new users without login, check creation date
    if (this.includeNewUsers && !candidate.lastLoginAt) {
      if (candidate.createdAt >= cutoffDate) {
        return true
      }
    }

    return false
  }

  /**
   * Get the cutoff date for this specification
   */
  getCutoffDate(): Date {
    return new Date(this.referenceDate.getTime() - this.days * 24 * 60 * 60 * 1000)
  }
}

/**
 * Convenience specification for users active in the last 7 days
 */
export class UserActiveLastWeekSpec extends UserActiveWithinDaysSpec {
  constructor() {
    super(7)
  }
}

/**
 * Convenience specification for users active in the last 30 days
 */
export class UserActiveLastMonthSpec extends UserActiveWithinDaysSpec {
  constructor() {
    super(30)
  }
}

/**
 * Convenience specification for users active in the last 90 days
 */
export class UserActiveLastQuarterSpec extends UserActiveWithinDaysSpec {
  constructor() {
    super(90)
  }
}

/**
 * Specification for identifying inactive users (NOT active within N days)
 * Useful for finding users who may need re-engagement
 */
export class UserInactiveForDaysSpec extends CompositeSpecification<User> {
  private readonly activeSpec: UserActiveWithinDaysSpec

  /**
   * @param days - Number of days of inactivity
   * @param excludeNewUsers - Whether to exclude newly created users (default: true)
   */
  constructor(
    days: number,
    excludeNewUsers: boolean = true
  ) {
    super()
    this.activeSpec = new UserActiveWithinDaysSpec(days, !excludeNewUsers)
  }

  isSatisfiedBy(candidate: User): boolean {
    return !this.activeSpec.isSatisfiedBy(candidate)
  }
}
