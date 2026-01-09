// src/domain/institution/value-objects/institution-id.ts

import { EntityId } from '@/domain/shared/entities/entity';
import { Result } from '@/domain/shared/types';
import { ValidationError } from '@/domain/shared/errors';

export class InstitutionId extends EntityId {
  private constructor(id?: string) {
    super(id);
  }

  /**
   * Create InstitutionId with validation (Result pattern)
   */
  public static create(id?: string): Result<InstitutionId, ValidationError> {
    if (!id || typeof id !== 'string') {
      return Result.fail(
        new ValidationError('InstitutionId must be a non-empty string', 'institutionId')
      );
    }

    // Trim whitespace
    const trimmed = id.trim();

    if (trimmed.length === 0) {
      return Result.fail(
        new ValidationError('InstitutionId cannot be empty', 'institutionId')
      );
    }

    // Normalize to lowercase and validate UUID format
    const normalized = trimmed.toLowerCase();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

    if (!uuidRegex.test(normalized)) {
      return Result.fail(
        new ValidationError('InstitutionId must be a valid UUID format', 'institutionId')
      );
    }

    return Result.ok(new InstitutionId(normalized));
  }

  /**
   * Generate a new InstitutionId
   */
  public static generate(): InstitutionId {
    return new InstitutionId();
  }

  /**
   * Create InstitutionId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  public static fromTrusted(id: string): InstitutionId {
    return new InstitutionId(id);
  }
}
