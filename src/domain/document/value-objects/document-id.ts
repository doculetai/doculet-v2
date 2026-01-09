// src/domain/document/value-objects/document-id.ts

import { EntityId } from '@/domain/shared/entities/entity';
import { Result } from '@/domain/shared/types';
import { ValidationError } from '@/domain/shared/errors';

export class DocumentId extends EntityId {
  private constructor(id?: string) {
    super(id);
  }

  /**
   * Create DocumentId with validation (Result pattern)
   */
  public static create(id?: string): Result<DocumentId, ValidationError> {
    if (!id || typeof id !== 'string') {
      return Result.fail(
        new ValidationError('DocumentId must be a non-empty string', 'documentId')
      );
    }

    // Trim whitespace
    const trimmed = id.trim();

    if (trimmed.length === 0) {
      return Result.fail(
        new ValidationError('DocumentId cannot be empty', 'documentId')
      );
    }

    // Normalize to lowercase and validate UUID format
    const normalized = trimmed.toLowerCase();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

    if (!uuidRegex.test(normalized)) {
      return Result.fail(
        new ValidationError('DocumentId must be a valid UUID format', 'documentId')
      );
    }

    return Result.ok(new DocumentId(normalized));
  }

  /**
   * Generate a new DocumentId
   */
  public static generate(): DocumentId {
    return new DocumentId();
  }

  /**
   * Create DocumentId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  public static fromTrusted(id: string): DocumentId {
    return new DocumentId(id);
  }
}