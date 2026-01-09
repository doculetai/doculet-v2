// src/domain/student/value-objects/student-id.ts

import { EntityId } from '@/domain/shared/entities/entity';
import { Result } from '@/domain/shared/types/result';
import { ValidationError } from '@/domain/shared/errors';

export class StudentId extends EntityId {
  private constructor(id: string) {
    super(id);
  }

  public static create(id: string): Result<StudentId, ValidationError> {
    if (!id || typeof id !== 'string' || id.trim() === '') {
      return Result.fail(new ValidationError('Student ID is required', 'studentId'))
    }

    const normalized = id.trim();
    return Result.ok(new StudentId(normalized));
  }
}