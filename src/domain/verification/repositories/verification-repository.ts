// src/domain/verification/repositories/verification-repository.ts

import type { Verification } from '@/domain/verification/aggregates/verification';
import type { VerificationId } from '@/domain/verification/value-objects/verification-id';
import type { StudentId as _StudentId } from '@/domain/student/value-objects/student-id';
import type { InstitutionId as _InstitutionId } from '@/domain/institution/value-objects/institution-id';
import type { DocumentId } from '@/domain/document/value-objects/document-id';
import type { UserId } from '@/domain/shared/value-objects/user-id';
import type { VerificationResult } from '@/domain/verification/entities/verification-result';
import type { PaginatedResult, PaginationParams } from '@/domain/shared/types';

export interface IVerificationRepository {
  findById(id: VerificationId): Promise<Verification | null>;
  findByDocumentId(documentId: DocumentId): Promise<Verification[]>;
  findByUserId(userId: UserId, pagination?: PaginationParams): Promise<PaginatedResult<Verification>>;
  save(verification: Verification): Promise<void>;

  /**
   * Save a verification step result to the verification_results table
   */
  saveResult(verificationId: VerificationId, result: VerificationResult): Promise<void>;
}