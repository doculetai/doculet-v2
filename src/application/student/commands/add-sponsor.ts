/**
 * Add Sponsor Command
 *
 * Adds a sponsorship reference to a student's profile.
 * This links the student to an accepted sponsorship, allowing
 * the student to track their sponsors and related attestations.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { type IStudentRepository } from '@/domain/student'
import { StudentId } from '@/domain/student/value-objects'
import { type ISponsorshipRepository, SponsorshipId } from '@/domain/sponsorship'

/**
 * Command to add a sponsor to student profile
 */
export class AddSponsorCommand extends BaseCommand<void> {
  readonly commandType = 'student.addSponsor'

  constructor(
    readonly studentId: string,
    readonly sponsorshipId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for AddSponsorCommand
 */
export class AddSponsorHandler
  implements ICommandHandler<AddSponsorCommand, void>
{
  readonly handlesCommand = 'student.addSponsor'

  constructor(
    private readonly studentRepository: IStudentRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository
  ) {}

  async execute(
    command: AddSponsorCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate student ID
    const studentIdResult = StudentId.create(command.studentId)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid student ID format'
        )
      )
    }

    // 2. Validate sponsorship ID format (basic UUID validation)
    if (!command.sponsorshipId || command.sponsorshipId.trim() === '') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsorship ID is required'
        )
      )
    }

    // 3. Load the student
    const studentResult = await this.studentRepository.findById(
      studentIdResult.value
    )
    if (!Result.isOk(studentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Student not found: ${command.studentId}`
        )
      )
    }

    const student = studentResult.value

    // 4. Verify the sponsorship exists and is accepted
    if (!SponsorshipId.isValid(command.sponsorshipId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsorship ID format'
        )
      )
    }

    const sponsorshipId = SponsorshipId.fromString(command.sponsorshipId)
    const sponsorshipResult = await this.sponsorshipRepository.findById(sponsorshipId)
    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Sponsorship not found: ${command.sponsorshipId}`
        )
      )
    }

    const sponsorship = sponsorshipResult.value

    // 5. Verify sponsorship belongs to this student (StudentId = UserId)
    if (!sponsorship.studentId.equals(student.id)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Sponsorship does not belong to this student'
        )
      )
    }

    // 6. Verify sponsorship is in accepted status
    if (!sponsorship.status.isAccepted()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Only accepted sponsorships can be added to student profile'
        )
      )
    }

    // 7. Execute domain command (addSponsor takes sponsorshipId, sponsorUserId, relationship)
    const addResult = student.addSponsor(
      command.sponsorshipId,
      sponsorship.sponsorId.value,
      sponsorship.relationship.value
    )
    if (!Result.isOk(addResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.CONFLICT, addResult.error.message)
      )
    }

    // 8. Save changes
    const saveResult = await this.studentRepository.update(student)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
