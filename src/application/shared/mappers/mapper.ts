/**
 * Base Mapper Interfaces
 *
 * Defines consistent mapping contracts between domain entities and DTOs.
 * These interfaces ensure systematic, type-safe mapping at API boundaries.
 */

/**
 * Paginated result structure for collection mappings
 */
export interface PaginatedDto<TDto> {
  items: TDto[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

/**
 * Base mapper interface for converting between domain and DTO types
 *
 * @typeParam TDomain - The domain entity type
 * @typeParam TDto - The DTO type for external representation
 *
 * @example
 * ```typescript
 * class UserMapper implements IMapper<User, UserDTO> {
 *   toDto(user: User): UserDTO {
 *     return { id: user.id.value, email: user.email.value }
 *   }
 * }
 * ```
 */
export interface IMapper<TDomain, TDto> {
  /**
   * Convert a domain entity to its DTO representation
   * @param domain - The domain entity to convert
   * @returns The DTO representation
   */
  toDto(domain: TDomain): TDto

  /**
   * Convert a DTO back to domain entity (optional for read-only DTOs)
   * @param dto - The DTO to convert
   * @returns The domain entity representation
   */
  toDomain?(dto: TDto): TDomain
}

/**
 * Extended mapper interface for collection operations
 *
 * @typeParam TDomain - The domain entity type
 * @typeParam TDto - The DTO type for external representation
 *
 * @example
 * ```typescript
 * class DocumentMapper implements ICollectionMapper<Document, DocumentDTO> {
 *   toDto(doc: Document): DocumentDTO { ... }
 *   toDtoList(docs: Document[]): DocumentDTO[] { ... }
 *   toPaginatedDto(docs: Document[], total: number, page: number, pageSize: number) { ... }
 * }
 * ```
 */
export interface ICollectionMapper<TDomain, TDto> extends IMapper<TDomain, TDto> {
  /**
   * Convert a list of domain entities to DTOs
   * @param domains - Array of domain entities
   * @returns Array of DTOs
   */
  toDtoList(domains: TDomain[]): TDto[]

  /**
   * Create a paginated DTO response
   * @param domains - Array of domain entities for the current page
   * @param total - Total count of all matching entities
   * @param page - Current page number (1-indexed)
   * @param pageSize - Number of items per page
   * @returns Paginated DTO response
   */
  toPaginatedDto(
    domains: TDomain[],
    total: number,
    page: number,
    pageSize: number
  ): PaginatedDto<TDto>
}

/**
 * Abstract base class implementing common collection mapper functionality
 *
 * @typeParam TDomain - The domain entity type
 * @typeParam TDto - The DTO type for external representation
 */
export abstract class BaseMapper<TDomain, TDto>
  implements ICollectionMapper<TDomain, TDto>
{
  /**
   * Convert a domain entity to DTO - must be implemented by subclasses
   */
  abstract toDto(domain: TDomain): TDto

  /**
   * Convert a list of domain entities to DTOs with null/undefined filtering
   */
  toDtoList(domains: TDomain[]): TDto[] {
    if (!domains || !Array.isArray(domains)) {
      return []
    }
    return domains
      .filter((domain): domain is TDomain => domain !== null && domain !== undefined)
      .map((domain) => this.toDto(domain))
  }

  /**
   * Create a paginated DTO response with computed pagination metadata
   */
  toPaginatedDto(
    domains: TDomain[],
    total: number,
    page: number,
    pageSize: number
  ): PaginatedDto<TDto> {
    const items = this.toDtoList(domains)
    const totalPages = Math.ceil(total / pageSize)

    return {
      items,
      total,
      page,
      pageSize,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    }
  }

  /**
   * Helper to safely convert optional nested objects
   */
  protected mapOptional<T, R>(
    value: T | null | undefined,
    mapper: (v: T) => R
  ): R | null {
    if (value === null || value === undefined) {
      return null
    }
    return mapper(value)
  }

  /**
   * Helper to safely convert dates to ISO strings
   */
  protected toIsoString(date: Date | null | undefined): string | null {
    if (date === null || date === undefined) {
      return null
    }
    return date.toISOString()
  }

  /**
   * Helper to safely convert dates to ISO strings (non-nullable version)
   */
  protected toIsoStringRequired(date: Date): string {
    return date.toISOString()
  }
}
