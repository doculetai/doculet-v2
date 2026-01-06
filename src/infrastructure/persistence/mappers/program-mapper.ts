/**
 * Program Mapper
 *
 * Maps between Program entity and Supabase programs table.
 */

import { Program } from '@/domain/university/entities/program'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import { UniversityId } from '@/domain/university/value-objects/university-id'
import { ProgramType } from '@/domain/university/value-objects/program-type'
import { Intake, type IntakeSeason } from '@/domain/university/value-objects/intake'
import { FundingRequirement, type FundingPeriod } from '@/domain/university/value-objects/funding-requirement'
import { Result } from '@/domain/shared/types'

/**
 * JSON structure for funding requirement in database
 */
interface FundingRequirementJson {
  tuitionCents: number
  livingExpensesCents: number
  healthInsuranceCents: number
  booksCents: number
  transportationCents: number
  otherCents: number
  period: string
  programDurationMonths: number
}

/**
 * JSON structure for intake in database
 */
interface IntakeJson {
  season: string
  year: number
}

/**
 * Database row type for programs table
 */
export interface ProgramPersistenceData {
  id: string
  university_id: string
  name: string
  code: string
  type: string
  department: string
  description: string | null
  funding_requirement: FundingRequirementJson
  available_intakes: IntakeJson[]
  application_deadlines: Record<string, string> | null
  is_active: boolean
  created_at: string
  updated_at: string
}

/**
 * Mapper for Program entity
 */
export class ProgramMapper {
  /**
   * Convert database row to domain entity
   */
  static toDomain(row: ProgramPersistenceData): Program | null {
    // Create IDs
    const id = ProgramId.fromTrusted(row.id)
    const universityId = UniversityId.fromTrusted(row.university_id)

    // Create program type
    const typeResult = ProgramType.create(row.type)
    if (!Result.isOk(typeResult)) {
      console.error('Failed to create ProgramType:', typeResult.error.message)
      return null
    }

    // Create funding requirement
    const fr = row.funding_requirement
    const fundingResult = FundingRequirement.create({
      tuitionCentsUSD: fr.tuitionCents,
      livingExpensesCentsUSD: fr.livingExpensesCents,
      healthInsuranceCentsUSD: fr.healthInsuranceCents,
      booksCentsUSD: fr.booksCents,
      transportationCentsUSD: fr.transportationCents,
      otherCentsUSD: fr.otherCents,
      period: fr.period as FundingPeriod,
      programDurationMonths: fr.programDurationMonths,
    })
    if (!Result.isOk(fundingResult)) {
      console.error('Failed to create FundingRequirement:', fundingResult.error.message)
      return null
    }

    // Create intakes
    const availableIntakes = this.mapIntakesToDomain(row.available_intakes)

    // Create application deadlines map
    const applicationDeadlines = this.mapDeadlinesToDomain(row.application_deadlines)

    // Reconstitute entity
    return Program.reconstitute({
      id,
      universityId,
      name: row.name,
      code: row.code,
      type: typeResult.value,
      department: row.department,
      description: row.description,
      fundingRequirement: fundingResult.value,
      availableIntakes,
      applicationDeadlines,
      isActive: row.is_active,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    })
  }

  /**
   * Map intake JSON array to domain objects
   */
  private static mapIntakesToDomain(intakesJson: IntakeJson[]): Intake[] {
    if (!intakesJson || intakesJson.length === 0) return []

    return intakesJson
      .map((ij) => {
        const result = Intake.create({
          season: ij.season as IntakeSeason,
          year: ij.year,
        })
        return Result.isOk(result) ? result.value : null
      })
      .filter((intake): intake is Intake => intake !== null)
  }

  /**
   * Map deadlines JSON to domain Map
   */
  private static mapDeadlinesToDomain(
    deadlinesJson: Record<string, string> | null
  ): Map<string, Date> {
    const map = new Map<string, Date>()
    if (!deadlinesJson) return map

    for (const [key, value] of Object.entries(deadlinesJson)) {
      map.set(key, new Date(value))
    }
    return map
  }

  /**
   * Convert domain entity to database row for insert
   */
  static toInsert(program: Program): Omit<ProgramPersistenceData, 'created_at' | 'updated_at'> {
    return {
      id: program.id.value,
      university_id: program.universityId.value,
      name: program.name,
      code: program.code,
      type: program.type.value,
      department: program.department,
      description: program.description,
      funding_requirement: this.mapFundingRequirementToJson(program.fundingRequirement),
      available_intakes: this.mapIntakesToJson(program.availableIntakes),
      application_deadlines: this.mapDeadlinesToJson(program.applicationDeadlines),
      is_active: program.isActive,
    }
  }

  /**
   * Convert domain entity to database row for update
   */
  static toUpdate(program: Program): Partial<ProgramPersistenceData> {
    return {
      name: program.name,
      code: program.code,
      type: program.type.value,
      department: program.department,
      description: program.description,
      funding_requirement: this.mapFundingRequirementToJson(program.fundingRequirement),
      available_intakes: this.mapIntakesToJson(program.availableIntakes),
      application_deadlines: this.mapDeadlinesToJson(program.applicationDeadlines),
      is_active: program.isActive,
    }
  }

  /**
   * Convert FundingRequirement to JSON for storage
   */
  private static mapFundingRequirementToJson(fr: FundingRequirement): FundingRequirementJson {
    return {
      tuitionCents: fr.tuitionCents,
      livingExpensesCents: fr.livingExpensesCents,
      healthInsuranceCents: fr.healthInsuranceCents,
      booksCents: fr.booksCents,
      transportationCents: fr.transportationCents,
      otherCents: fr.otherCents,
      period: fr.period,
      programDurationMonths: fr.programDurationMonths,
    }
  }

  /**
   * Convert Intake[] to JSON for storage
   */
  private static mapIntakesToJson(intakes: readonly Intake[]): IntakeJson[] {
    return intakes.map((intake) => ({
      season: intake.season,
      year: intake.year,
    }))
  }

  /**
   * Convert deadlines Map to JSON for storage
   */
  private static mapDeadlinesToJson(
    deadlines: ReadonlyMap<string, Date>
  ): Record<string, string> | null {
    if (deadlines.size === 0) return null

    const result: Record<string, string> = {}
    for (const [key, value] of deadlines) {
      result[key] = value.toISOString()
    }
    return result
  }
}
