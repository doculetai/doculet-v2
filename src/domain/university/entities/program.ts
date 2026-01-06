/**
 * Program Entity
 *
 * Represents an academic program offered by a university.
 * This is an entity (not aggregate) because it's managed by the University aggregate
 * but can also be referenced independently by Applications.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { ProgramId } from '../value-objects/program-id'
import { UniversityId } from '../value-objects/university-id'
import { ProgramType } from '../value-objects/program-type'
import { FundingRequirement } from '../value-objects/funding-requirement'
import { Intake } from '../value-objects/intake'

interface CreateProgramProps {
  universityId: UniversityId
  name: string
  code: string
  type: ProgramType
  department: string
  description?: string
  fundingRequirement: FundingRequirement
  availableIntakes: Intake[]
  applicationDeadlines?: Map<string, Date>
  isActive?: boolean
}

interface ReconstituteProgramProps {
  id: ProgramId
  universityId: UniversityId
  name: string
  code: string
  type: ProgramType
  department: string
  description: string | null
  fundingRequirement: FundingRequirement
  availableIntakes: Intake[]
  applicationDeadlines: Map<string, Date>
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export class Program {
  private readonly _id: ProgramId
  private readonly _universityId: UniversityId
  private _name: string
  private _code: string
  private _type: ProgramType
  private _department: string
  private _description: string | null
  private _fundingRequirement: FundingRequirement
  private _availableIntakes: Intake[]
  private _applicationDeadlines: Map<string, Date>
  private _isActive: boolean
  private _createdAt: Date
  private _updatedAt: Date

  private constructor(
    id: ProgramId,
    props: {
      universityId: UniversityId
      name: string
      code: string
      type: ProgramType
      department: string
      description: string | null
      fundingRequirement: FundingRequirement
      availableIntakes: Intake[]
      applicationDeadlines: Map<string, Date>
      isActive: boolean
      createdAt: Date
      updatedAt: Date
    }
  ) {
    this._id = id
    this._universityId = props.universityId
    this._name = props.name
    this._code = props.code
    this._type = props.type
    this._department = props.department
    this._description = props.description
    this._fundingRequirement = props.fundingRequirement
    this._availableIntakes = props.availableIntakes
    this._applicationDeadlines = props.applicationDeadlines
    this._isActive = props.isActive
    this._createdAt = props.createdAt
    this._updatedAt = props.updatedAt
  }

  // Getters
  get id(): ProgramId { return this._id }
  get universityId(): UniversityId { return this._universityId }
  get name(): string { return this._name }
  get code(): string { return this._code }
  get type(): ProgramType { return this._type }
  get department(): string { return this._department }
  get description(): string | null { return this._description }
  get fundingRequirement(): FundingRequirement { return this._fundingRequirement }
  get availableIntakes(): readonly Intake[] { return this._availableIntakes }
  get applicationDeadlines(): ReadonlyMap<string, Date> { return this._applicationDeadlines }
  get isActive(): boolean { return this._isActive }
  get createdAt(): Date { return this._createdAt }
  get updatedAt(): Date { return this._updatedAt }

  get displayName(): string {
    return `${this._name} (${this._code})`
  }

  get fullName(): string {
    return `${this._type.label} in ${this._name}`
  }

  static create(props: CreateProgramProps): Result<Program, ValidationError> {
    // Validate name
    if (!props.name || props.name.trim().length < 3) {
      return Result.fail(
        new ValidationError('Program', 'Program name must be at least 3 characters')
      )
    }

    // Validate code
    if (!props.code || props.code.trim().length < 2) {
      return Result.fail(
        new ValidationError('Program', 'Program code must be at least 2 characters')
      )
    }

    // Validate department
    if (!props.department || props.department.trim().length < 2) {
      return Result.fail(
        new ValidationError('Program', 'Department must be at least 2 characters')
      )
    }

    // Validate available intakes
    if (!props.availableIntakes || props.availableIntakes.length === 0) {
      return Result.fail(
        new ValidationError('Program', 'At least one available intake is required')
      )
    }

    const now = new Date()
    const program = new Program(ProgramId.generate(), {
      universityId: props.universityId,
      name: props.name.trim(),
      code: props.code.trim().toUpperCase(),
      type: props.type,
      department: props.department.trim(),
      description: props.description?.trim() ?? null,
      fundingRequirement: props.fundingRequirement,
      availableIntakes: [...props.availableIntakes],
      applicationDeadlines: props.applicationDeadlines ?? new Map(),
      isActive: props.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    })

    return Result.ok(program)
  }

  static reconstitute(props: ReconstituteProgramProps): Program {
    return new Program(props.id, {
      universityId: props.universityId,
      name: props.name,
      code: props.code,
      type: props.type,
      department: props.department,
      description: props.description,
      fundingRequirement: props.fundingRequirement,
      availableIntakes: props.availableIntakes,
      applicationDeadlines: props.applicationDeadlines,
      isActive: props.isActive,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    })
  }

  // Commands
  updateDetails(updates: {
    name?: string
    description?: string
    department?: string
  }): Result<void, ValidationError> {
    if (updates.name !== undefined) {
      if (updates.name.trim().length < 3) {
        return Result.fail(
          new ValidationError('Program', 'Program name must be at least 3 characters')
        )
      }
      this._name = updates.name.trim()
    }

    if (updates.description !== undefined) {
      this._description = updates.description.trim() || null
    }

    if (updates.department !== undefined) {
      if (updates.department.trim().length < 2) {
        return Result.fail(
          new ValidationError('Program', 'Department must be at least 2 characters')
        )
      }
      this._department = updates.department.trim()
    }

    this._updatedAt = new Date()
    return Result.ok(undefined)
  }

  updateFundingRequirement(funding: FundingRequirement): void {
    this._fundingRequirement = funding
    this._updatedAt = new Date()
  }

  addIntake(intake: Intake): void {
    // Don't add duplicates
    if (!this._availableIntakes.some(i => i.equals(intake))) {
      this._availableIntakes.push(intake)
      this._updatedAt = new Date()
    }
  }

  removeIntake(intake: Intake): void {
    this._availableIntakes = this._availableIntakes.filter(i => !i.equals(intake))
    this._updatedAt = new Date()
  }

  setDeadline(intake: Intake, deadline: Date): void {
    this._applicationDeadlines.set(intake.toString(), deadline)
    this._updatedAt = new Date()
  }

  activate(): void {
    this._isActive = true
    this._updatedAt = new Date()
  }

  deactivate(): void {
    this._isActive = false
    this._updatedAt = new Date()
  }

  archive(): void {
    this._isActive = false
    this._updatedAt = new Date()
  }

  updateName(name: string): void {
    this._name = name
    this._updatedAt = new Date()
  }

  updateCode(code: string): void {
    this._code = code
    this._updatedAt = new Date()
  }

  updateDepartment(department: string): void {
    this._department = department
    this._updatedAt = new Date()
  }

  updateDescription(description: string | null): void {
    this._description = description
    this._updatedAt = new Date()
  }

  updateIntakes(intakes: Intake[]): void {
    this._availableIntakes = [...intakes]
    this._updatedAt = new Date()
  }

  updateDeadlines(deadlines: Map<string, Date>): void {
    this._applicationDeadlines = new Map(deadlines)
    this._updatedAt = new Date()
  }

  // Queries
  getDeadlineForIntake(intake: Intake): Date | null {
    // Check specific deadline first
    const specificDeadline = this._applicationDeadlines.get(intake.toString())
    if (specificDeadline) {
      return specificDeadline
    }
    // Fall back to intake's default deadline
    return intake.applicationDeadline
  }

  isIntakeAvailable(intake: Intake): boolean {
    return this._availableIntakes.some(i => i.equals(intake))
  }

  getNextAvailableIntake(): Intake | null {
    const now = new Date()
    const upcoming = this._availableIntakes
      .filter(i => !i.hasStarted(now))
      .sort((a, b) => a.compareTo(b))

    return upcoming[0] ?? null
  }

  canAcceptApplications(forIntake?: Intake): boolean {
    if (!this._isActive) return false

    const intake = forIntake ?? this.getNextAvailableIntake()
    if (!intake) return false

    const deadline = this.getDeadlineForIntake(intake)
    if (!deadline) return true // No deadline means always open

    return new Date() < deadline
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      universityId: this._universityId.value,
      name: this._name,
      code: this._code,
      type: this._type.toJSON(),
      department: this._department,
      description: this._description,
      fundingRequirement: this._fundingRequirement.toJSON(),
      availableIntakes: this._availableIntakes.map(i => i.toJSON()),
      applicationDeadlines: Object.fromEntries(this._applicationDeadlines),
      isActive: this._isActive,
      displayName: this.displayName,
      fullName: this.fullName,
      nextAvailableIntake: this.getNextAvailableIntake()?.toJSON() ?? null,
      canAcceptApplications: this.canAcceptApplications(),
      createdAt: this._createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
    }
  }
}
