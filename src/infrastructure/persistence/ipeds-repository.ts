/**
 * IPEDS Repository
 * 
 * Repository for querying IPEDS institutional and program data
 */

import { SimpleSupabaseRepository } from './supabase/base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './supabase/client'
import type { IEventDispatcher } from './supabase/base-repository'
import type { IPEDSInstitution, IPEDSProgram, IPEDSSearchFilters, IPEDSSearchResult } from '../ipeds/types'

// ============================================================================
// Database Row Types
// ============================================================================

interface IPEDSInstitutionRow {
  unitid: string
  name: string
  alias?: string | null
  city: string
  state: string
  zip?: string | null
  website?: string | null
  sector: string
  level: string
  control: string
  latitude?: number | null
  longitude?: number | null
  enrollment_total?: number | null
  enrollment_undergrad?: number | null
  enrollment_graduate?: number | null
  enrollment_international?: number | null
  enrollment_international_pct?: number | null
  tuition_in_state_cents?: number | null
  tuition_out_state_cents?: number | null
  fees_in_state_cents?: number | null
  fees_out_state_cents?: number | null
  room_board_cents?: number | null
  books_supplies_cents?: number | null
  admissions_data?: unknown
  metadata?: unknown
  data_year: number
}

interface IPEDSProgramRow {
  id: string
  unitid: string
  cip_code: string
  cip_title: string
  cip_category?: string | null
  award_level: string
  level_code?: string | null
  completions?: number | null
  completions_male?: number | null
  completions_female?: number | null
  data_year: number
}

// ============================================================================
// Repository
// ============================================================================

export class IPEDSRepository extends SimpleSupabaseRepository {
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  /**
   * Find institution by IPEDS UNITID
   */
  async findByUnitId(unitid: string, year?: number): Promise<IPEDSInstitution | null> {
    try {
      let query = (this.client as any)
        .from('ipeds_institutions')
        .select('*')
        .eq('unitid', unitid)
        .order('data_year', { ascending: false })
        .limit(1)

      if (year) {
        query = query.eq('data_year', year)
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      if (!data || data.length === 0) {
        return null
      }

      return this.mapInstitutionRow(data[0] as IPEDSInstitutionRow)
    } catch (error) {
      this.handleError(error, 'findByUnitId')
    }
  }

  /**
   * Search institutions with filters
   */
  async search(
    query: string,
    filters: IPEDSSearchFilters = {},
    limit: number = 50
  ): Promise<IPEDSSearchResult[]> {
    try {
      // Use full-text search function if available, otherwise use LIKE
      let dbQuery = (this.client as any)
        .from('ipeds_institutions')
        .select('unitid, name, city, state, sector, level, enrollment_total, tuition_out_state_cents, website')
        .ilike('name', `%${query}%`)
        .order('name')
        .limit(limit)

      // Apply filters
      if (filters.state) {
        dbQuery = dbQuery.eq('state', filters.state)
      }

      if (filters.sector) {
        dbQuery = dbQuery.eq('sector', filters.sector)
      }

      if (filters.level) {
        dbQuery = dbQuery.eq('level', filters.level)
      }

      if (filters.minEnrollment) {
        dbQuery = dbQuery.gte('enrollment_total', filters.minEnrollment)
      }

      if (filters.maxEnrollment) {
        dbQuery = dbQuery.lte('enrollment_total', filters.maxEnrollment)
      }

      if (filters.minTuition) {
        dbQuery = dbQuery.gte('tuition_out_state_cents', filters.minTuition * 100)
      }

      if (filters.maxTuition) {
        dbQuery = dbQuery.lte('tuition_out_state_cents', filters.maxTuition * 100)
      }

      // Get latest year data
      const latestYear = await this.getLatestDataYear()
      if (latestYear) {
        dbQuery = dbQuery.eq('data_year', latestYear)
      }

      const { data, error } = await dbQuery

      if (error) {
        throw error
      }

      return (data || []).map((row: any) => this.mapSearchResult(row))
    } catch (error) {
      this.handleError(error, 'search')
    }
  }

  /**
   * Get programs for an institution
   */
  async getProgramsByUnitId(
    unitid: string,
    year?: number
  ): Promise<IPEDSProgram[]> {
    try {
      let query = (this.client as any)
        .from('ipeds_programs')
        .select('*')
        .eq('unitid', unitid)
        .order('cip_code', { ascending: true })

      if (year) {
        query = query.eq('data_year', year)
      } else {
        // Get latest year
        const latestYear = await this.getLatestDataYear()
        if (latestYear) {
          query = query.eq('data_year', latestYear)
        }
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      return (data || []).map((row: any) => this.mapProgramRow(row as IPEDSProgramRow))
    } catch (error) {
      this.handleError(error, 'getProgramsByUnitId')
    }
  }

  /**
   * Get programs by CIP code
   */
  async getProgramsByCipCode(
    cipCode: string,
    year?: number
  ): Promise<Array<IPEDSProgram & { institutionName: string }>> {
    try {
      let query = (this.client as any)
        .from('ipeds_programs')
        .select(`
          *,
          ipeds_institutions!inner(name)
        `)
        .eq('cip_code', cipCode)
        .order('completions', { ascending: false, nullsFirst: false })

      if (year) {
        query = query.eq('data_year', year)
      } else {
        const latestYear = await this.getLatestDataYear()
        if (latestYear) {
          query = query.eq('data_year', latestYear)
        }
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      return (data || []).map((row: any) => ({
        ...this.mapProgramRow(row as IPEDSProgramRow),
        institutionName: row.ipeds_institutions?.name || '',
      }))
    } catch (error) {
      this.handleError(error, 'getProgramsByCipCode')
    }
  }

  /**
   * Get tuition data for an institution
   */
  async getTuitionData(unitid: string, year?: number): Promise<{
    tuitionInStateCents?: number
    tuitionOutStateCents?: number
    feesInStateCents?: number
    feesOutStateCents?: number
    roomBoardCents?: number
    booksSuppliesCents?: number
  } | null> {
    try {
      const institution = await this.findByUnitId(unitid, year)
      
      if (!institution) {
        return null
      }

      return {
        tuitionInStateCents: institution.tuitionInStateCents,
        tuitionOutStateCents: institution.tuitionOutStateCents,
        feesInStateCents: institution.feesInStateCents,
        feesOutStateCents: institution.feesOutStateCents,
        roomBoardCents: institution.roomBoardCents,
        booksSuppliesCents: institution.booksSuppliesCents,
      }
    } catch (error) {
      this.handleError(error, 'getTuitionData')
    }
  }

  /**
   * Get latest data year available
   */
  async getLatestDataYear(): Promise<number | null> {
    try {
      // Use the database function if available
      const { data, error } = await (this.client as any).rpc('get_latest_ipeds_year')

      if (error) {
        // Fallback to query
        const { data: queryData, error: queryError } = await (this.client as any)
          .from('ipeds_institutions')
          .select('data_year')
          .order('data_year', { ascending: false })
          .limit(1)
          .single()

        if (queryError) {
          throw queryError
        }

        return (queryData as any)?.data_year || null
      }

      return data || null
    } catch (error) {
      console.error('[IPEDSRepository] Error getting latest year:', error)
      return null
    }
  }

  /**
   * Bulk upsert institutions
   */
  async upsertInstitutions(institutions: IPEDSInstitution[]): Promise<void> {
    try {
      const rows = institutions.map(inst => this.mapInstitutionToRow(inst))

      const { error } = await (this.client as any)
        .from('ipeds_institutions')
        .upsert(rows, {
          onConflict: 'unitid,data_year',
        })

      if (error) {
        throw error
      }
    } catch (error) {
      this.handleError(error, 'upsertInstitutions')
    }
  }

  /**
   * Bulk upsert programs
   */
  async upsertPrograms(programs: IPEDSProgram[]): Promise<void> {
    try {
      const rows = programs.map(prog => this.mapProgramToRow(prog))

      const { error } = await (this.client as any)
        .from('ipeds_programs')
        .upsert(rows, {
          onConflict: 'unitid,cip_code,award_level,data_year',
          ignoreDuplicates: false,
        })

      if (error) {
        throw error
      }
    } catch (error) {
      this.handleError(error, 'upsertPrograms')
    }
  }

  // ============================================================================
  // Mapping Functions
  // ============================================================================

  private mapInstitutionRow(row: IPEDSInstitutionRow): IPEDSInstitution {
    return {
      unitid: row.unitid,
      name: row.name,
      alias: row.alias || undefined,
      city: row.city,
      state: row.state,
      zip: row.zip || '',
      website: row.website || undefined,
      sector: row.sector as IPEDSInstitution['sector'],
      level: row.level as IPEDSInstitution['level'],
      control: row.control as IPEDSInstitution['control'],
      latitude: row.latitude || undefined,
      longitude: row.longitude || undefined,
      enrollmentTotal: row.enrollment_total || undefined,
      enrollmentUndergrad: row.enrollment_undergrad || undefined,
      enrollmentGraduate: row.enrollment_graduate || undefined,
      enrollmentInternational: row.enrollment_international || undefined,
      enrollmentInternationalPct: row.enrollment_international_pct || undefined,
      tuitionInStateCents: row.tuition_in_state_cents || undefined,
      tuitionOutStateCents: row.tuition_out_state_cents || undefined,
      feesInStateCents: row.fees_in_state_cents || undefined,
      feesOutStateCents: row.fees_out_state_cents || undefined,
      roomBoardCents: row.room_board_cents || undefined,
      booksSuppliesCents: row.books_supplies_cents || undefined,
      admissionsData: row.admissions_data as IPEDSInstitution['admissionsData'],
      metadata: row.metadata as IPEDSInstitution['metadata'],
      dataYear: row.data_year,
    }
  }

  private mapInstitutionToRow(inst: IPEDSInstitution): Partial<IPEDSInstitutionRow> {
    return {
      unitid: inst.unitid,
      name: inst.name,
      alias: inst.alias || null,
      city: inst.city,
      state: inst.state,
      zip: inst.zip || null,
      website: inst.website || null,
      sector: inst.sector,
      level: inst.level,
      control: inst.control,
      latitude: inst.latitude || null,
      longitude: inst.longitude || null,
      enrollment_total: inst.enrollmentTotal || null,
      enrollment_undergrad: inst.enrollmentUndergrad || null,
      enrollment_graduate: inst.enrollmentGraduate || null,
      enrollment_international: inst.enrollmentInternational || null,
      enrollment_international_pct: inst.enrollmentInternationalPct || null,
      tuition_in_state_cents: inst.tuitionInStateCents || null,
      tuition_out_state_cents: inst.tuitionOutStateCents || null,
      fees_in_state_cents: inst.feesInStateCents || null,
      fees_out_state_cents: inst.feesOutStateCents || null,
      room_board_cents: inst.roomBoardCents || null,
      books_supplies_cents: inst.booksSuppliesCents || null,
      admissions_data: inst.admissionsData || null,
      metadata: inst.metadata || null,
      data_year: inst.dataYear,
    }
  }

  private mapProgramRow(row: IPEDSProgramRow): IPEDSProgram {
    return {
      unitid: row.unitid,
      cipCode: row.cip_code,
      cipTitle: row.cip_title,
      cipCategory: row.cip_category || undefined,
      awardLevel: row.award_level as IPEDSProgram['awardLevel'],
      levelCode: row.level_code || undefined,
      completions: row.completions || undefined,
      completionsMale: row.completions_male || undefined,
      completionsFemale: row.completions_female || undefined,
      dataYear: row.data_year,
    }
  }

  private mapProgramToRow(prog: IPEDSProgram): Partial<IPEDSProgramRow> {
    return {
      unitid: prog.unitid,
      cip_code: prog.cipCode,
      cip_title: prog.cipTitle,
      cip_category: prog.cipCategory || null,
      award_level: prog.awardLevel,
      level_code: prog.levelCode || null,
      completions: prog.completions || null,
      completions_male: prog.completionsMale || null,
      completions_female: prog.completionsFemale || null,
      data_year: prog.dataYear,
    }
  }

  private mapSearchResult(row: any): IPEDSSearchResult {
    return {
      unitid: row.unitid,
      name: row.name,
      city: row.city,
      state: row.state,
      sector: row.sector,
      level: row.level,
      enrollmentTotal: row.enrollment_total || undefined,
      tuitionOutStateCents: row.tuition_out_state_cents || undefined,
      website: row.website || undefined,
      relevance: row.relevance || undefined,
    }
  }
}

