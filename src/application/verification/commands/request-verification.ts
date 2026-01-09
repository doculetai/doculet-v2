// src/application/verification/commands/request-verification.ts

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs';
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors';
import { Result } from '@/domain/shared/types';
import { container } from '@/shared/container';
import { TYPES } from '@/shared/types';
import { Verification } from '@/domain/verification/aggregates/verification';
import { StudentId } from '@/domain/student/value-objects/student-id';
import { DocumentId } from '@/domain/document/value-objects/document-id';
import { InstitutionId } from '@/domain/institution/value-objects/institution-id';
import type { IVerificationRepository } from '@/domain/verification/repositories/verification-repository';

export class RequestVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'verification.request';

  constructor(
    readonly studentId: string,
    readonly documentId: string,
    readonly institutionId: string,
    correlationId?: string
  ) {
    super(correlationId);
  }
}

export class RequestVerificationHandler implements ICommandHandler<RequestVerificationCommand, void> {
  readonly handlesCommand = 'verification.request';

  private readonly verificationRepository: IVerificationRepository;

  constructor() {
    this.verificationRepository = container.get<IVerificationRepository>(TYPES.IVerificationRepository);
  }

  async execute(command: RequestVerificationCommand): Promise<Result<void, ApplicationError>> {
    const { studentId, documentId, institutionId } = command;

    // Validate student ID
    const studentIdResult = StudentId.create(studentId);
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid student ID: ${studentIdResult.error.message}`
        )
      );
    }

    // Validate document ID
    const documentIdResult = DocumentId.create(documentId);
    if (!Result.isOk(documentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid document ID: ${documentIdResult.error.message}`
        )
      );
    }

    // Validate institution ID
    const institutionIdResult = InstitutionId.create(institutionId);
    if (!Result.isOk(institutionIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid institution ID: ${institutionIdResult.error.message}`
        )
      );
    }

    const verification = Verification.create({
      studentId: studentIdResult.value,
      documentId: documentIdResult.value,
      institutionId: institutionIdResult.value,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await this.verificationRepository.save(verification);

    return Result.ok(undefined);
  }
}
