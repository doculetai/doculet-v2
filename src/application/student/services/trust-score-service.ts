// src/application/student/services/trust-score-service.ts

import { container } from '@/shared/container';
import { TYPES } from '@/infrastructure/di/types';
import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository';
import type { IDocumentRepository } from '@/domain/document/repositories/document-repository';
import { StudentId } from '@/domain/student/value-objects/student-id';
import type { VerificationStatusType as _VerificationStatusType } from '@/domain/verification/aggregates/verification';

export interface ITrustScoreService {
  calculateScore(studentId: StudentId): Promise<number>;
}

export class TrustScoreService implements ITrustScoreService {
  private readonly verificationRepository: IVerificationRepository;
  private readonly documentRepository: IDocumentRepository;

  constructor() {
    this.verificationRepository = container.get<IVerificationRepository>(TYPES.IVerificationRepository);
    this.documentRepository = container.get<IDocumentRepository>(TYPES.IDocumentRepository);
  }

  public async calculateScore(studentId: StudentId): Promise<number> {
    // Get all documents for the student (StudentId.value is the userId string)
    const result = await this.documentRepository.findByUserId(studentId.value);
    
    // Get verifications for all documents
    const allVerifications = [];
    for (const document of result.documents) {
      const verifications = await this.verificationRepository.findByDocumentId(document.id);
      allVerifications.push(...verifications);
    }

    // Placeholder logic for trust score calculation
    let score = 50; // Base score

    const completedVerifications = allVerifications.filter(v => v.status === 'completed' && v.result?.isSuccess);
    
    // Add points for each successful verification
    score += completedVerifications.length * 10;

    // Clamp score between 0 and 100
    return Math.max(0, Math.min(100, score));
  }
}
