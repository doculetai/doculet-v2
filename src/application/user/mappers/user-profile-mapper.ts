/**
 * User Profile Mapper
 *
 * Maps User aggregate to UserProfileDTO for public profile views.
 */

import { BaseMapper } from '@/application/shared/mappers'
import type { User } from '@/domain/user/aggregates/user'
import type { UserProfileDTO, AddressDTO } from '../dto'

/**
 * Maps User aggregate to profile DTO (public view)
 *
 * This mapper is used when exposing profile information to other users
 * or in contexts where full user details should not be exposed.
 */
export class UserProfileMapper extends BaseMapper<User, UserProfileDTO> {
  toDto(user: User): UserProfileDTO {
    const profile = user.profile
    return {
      firstName: profile.firstName ?? null,
      lastName: profile.lastName ?? null,
      dateOfBirth: this.toIsoString(profile.dateOfBirth),
      nationality: profile.nationality ?? null,
      address: this.mapOptional(profile.address, (addr) => this.mapAddress(addr)),
      avatar: profile.avatar ?? null,
      timezone: profile.timezone ?? null,
      language: profile.language ?? null,
    }
  }

  private mapAddress(address: NonNullable<User['profile']['address']>): AddressDTO {
    return {
      street: address.street ?? null,
      city: address.city ?? null,
      state: address.state ?? null,
      postalCode: address.postalCode ?? null,
      country: address.country ?? null,
    }
  }
}

/**
 * Singleton instance for convenience
 */
export const userProfileMapper = new UserProfileMapper()
