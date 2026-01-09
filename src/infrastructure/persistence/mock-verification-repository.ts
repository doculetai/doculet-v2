// src/infrastructure/persistence/mock-verification-repository.ts

import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository';
import type { Verification } from '@/domain/verification/aggregates/verification';
import type { VerificationResult } from '@/domain/verification/entities/verification-result';
import type { VerificationId } from '@/domain/verification/value-objects/verification-id';
import type { DocumentId } from '@/domain/document/value-objects/document-id';

export class MockVerificationRepository implements IVerificationRepository {
  private verifications: Verification[] = [];
  private results: Map<string, VerificationResult[]> = new Map();

  async findById(id: VerificationId): Promise<Verification | null> {
    await new Promise(resolve => setTimeout(resolve, 50)); // Simulate async
    // Note: Verification aggregate needs upgrade to have proper id - using workaround
    return this.verifications.find(v => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const vId = (v as any).id ?? (v as any)._id
      return vId?.value === id.value || vId?.equals?.(id)
    }) || null;
  }

  async findByDocumentId(documentId: DocumentId): Promise<Verification[]> {
    await new Promise(resolve => setTimeout(resolve, 50));
    return this.verifications.filter(v => v.documentId.equals(documentId));
  }

  async save(verification: Verification): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 50));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vId = (verification as any).id ?? (verification as any)._id
    const index = this.verifications.findIndex(v => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const existingId = (v as any).id ?? (v as any)._id
      return existingId?.value === vId?.value || existingId?.equals?.(vId)
    });
    if (index > -1) {
      this.verifications[index] = verification;
    } else {
      this.verifications.push(verification);
    }
  }

  async saveResult(verificationId: VerificationId, result: VerificationResult): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 50));
    const existing = this.results.get(verificationId.value) || [];
    existing.push(result);
    this.results.set(verificationId.value, existing);
  }

  // Helper method for tests to retrieve saved results
  getResults(verificationId: string): VerificationResult[] {
    return this.results.get(verificationId) || [];
  }
}
