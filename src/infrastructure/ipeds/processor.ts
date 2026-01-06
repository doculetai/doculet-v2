/**
 * IPEDS Data Processor
 * 
 * Parses and transforms IPEDS CSV/Excel files into normalized data structures
 */

import { promises as fs } from 'fs'
import { parse } from 'csv-parse/sync'
import type { IPEDSInstitution, IPEDSProgram } from './types'

// ============================================================================
// Types
// ============================================================================

export interface ProcessOptions {
  filePath: string
  type: 'institutions' | 'programs' | 'tuition' | 'enrollment'
  year: number
  skipValidation?: boolean
}

export interface ProcessResult {
  success: boolean
  records: Array<IPEDSInstitution | IPEDSProgram>
  errors: Array<{ row: number; message: string; data?: unknown }>
  warnings: Array<{ row: number; message: string; data?: unknown }>
  statistics: {
    totalRows: number
    processedRows: number
    skippedRows: number
    errorRows: number
  }
}

// ============================================================================
// IPEDS Field Mappings
// ============================================================================

/**
 * Map IPEDS HD (Institutional Characteristics) fields to our schema
 */
const _HD_FIELD_MAP: Record<string, keyof IPEDSInstitution> = {
  UNITID: 'unitid',
  INSTNM: 'name',
  IALIAS: 'alias',
  CITY: 'city',
  STABBR: 'state',
  ZIP: 'zip',
  WEBADDR: 'website',
  SECTOR: 'sector',
  ICLEVEL: 'level',
  CONTROL: 'control',
  LATITUDE: 'latitude',
  LONGITUD: 'longitude',
}

/**
 * Map IPEDS sector codes to our values
 */
function mapSector(code: string): IPEDSInstitution['sector'] | null {
  const sectorMap: Record<string, IPEDSInstitution['sector']> = {
    '1': 'public',
    '2': 'private-nonprofit',
    '3': 'private-forprofit',
  }
  return sectorMap[code] || null
}

/**
 * Map IPEDS level codes to our values
 */
function mapLevel(code: string): IPEDSInstitution['level'] | null {
  const levelMap: Record<string, IPEDSInstitution['level']> = {
    '1': '4-year',
    '2': '2-year',
    '3': 'less-than-2-year',
  }
  return levelMap[code] || null
}

/**
 * Map IPEDS control codes
 */
function _mapControl(code: string): IPEDSInstitution['control'] | null {
  const controlMap: Record<string, IPEDSInstitution['control']> = {
    '1': 'public',
    '2': 'private-nonprofit',
    '3': 'private-forprofit',
  }
  return controlMap[code] || null
}

/**
 * Map IPEDS award level codes
 */
function mapAwardLevel(code: string): IPEDSProgram['awardLevel'] | null {
  const levelMap: Record<string, IPEDSProgram['awardLevel']> = {
    '1': 'certificate',
    '2': 'associates',
    '3': 'bachelors',
    '4': 'masters',
    '5': 'doctorate',
    '6': 'professional',
  }
  return levelMap[code] || null
}

// ============================================================================
// CSV Parsing
// ============================================================================

/**
 * Parse IPEDS CSV file
 * IPEDS CSV files often have:
 * - Header row with field names
 * - Variable-length records
 * - Special encoding/formatting
 */
async function parseIPEDSCSV(filePath: string): Promise<Array<Record<string, string>>> {
  const content = await fs.readFile(filePath, 'utf-8')
  
  // IPEDS files may have BOM or special encoding
  const cleanContent = content.replace(/^\uFEFF/, '') // Remove BOM if present
  
  const records = parse(cleanContent, {
    columns: true, // Use first row as column names
    skip_empty_lines: true,
    trim: true,
    relax_quotes: true,
    relax_column_count: true, // Handle variable-length rows
  })
  
  return records as Array<Record<string, string>>
}

// ============================================================================
// Data Transformation
// ============================================================================

/**
 * Transform IPEDS HD record to our institution format
 */
function transformInstitutionRecord(
  record: Record<string, string>,
  year: number
): IPEDSInstitution | null {
  const unitid = record.UNITID?.trim()
  
  if (!unitid) {
    return null // Skip records without UNITID
  }
  
  // Map basic fields
  const institution: Partial<IPEDSInstitution> = {
    unitid,
    name: record.INSTNM?.trim() || '',
    alias: record.IALIAS?.trim() || undefined,
    city: record.CITY?.trim() || '',
    state: record.STABBR?.trim() || '',
    zip: record.ZIP?.trim() || '',
    website: record.WEBADDR?.trim() || undefined,
    dataYear: year,
  }
  
  // Map sector
  if (record.SECTOR) {
    const sector = mapSector(record.SECTOR)
    if (sector) {
      institution.sector = sector
      institution.control = sector // Control typically matches sector
    }
  }
  
  // Map level
  if (record.ICLEVEL) {
    const level = mapLevel(record.ICLEVEL)
    if (level) {
      institution.level = level
    }
  }
  
  // Map coordinates
  if (record.LATITUDE) {
    const lat = parseFloat(record.LATITUDE)
    if (!isNaN(lat)) institution.latitude = lat
  }
  
  if (record.LONGITUD) {
    const lon = parseFloat(record.LONGITUD)
    if (!isNaN(lon)) institution.longitude = lon
  }
  
  // Validate required fields
  if (!institution.name || !institution.state) {
    return null
  }
  
  return institution as IPEDSInstitution
}

/**
 * Transform IPEDS C (Completions) record to our program format
 */
function transformProgramRecord(
  record: Record<string, string>,
  year: number
): IPEDSProgram | null {
  const unitid = record.UNITID?.trim()
  const cipCode = record.CIPCODE?.trim()
  
  if (!unitid || !cipCode) {
    return null
  }
  
  const awardLevel = record.AWLEVEL ? mapAwardLevel(record.AWLEVEL) : null
  
  if (!awardLevel) {
    return null
  }
  
  const program: IPEDSProgram = {
    unitid,
    cipCode,
    cipTitle: record.CIPTITLE?.trim() || '',
    cipCategory: record.CIPCAT?.trim() || undefined,
    awardLevel,
    levelCode: record.AWLEVEL,
    completions: record.CTOTALT ? parseInt(record.CTOTALT, 10) : undefined,
    completionsMale: record.CMALE ? parseInt(record.CMALE, 10) : undefined,
    completionsFemale: record.CFEMALE ? parseInt(record.CFEMALE, 10) : undefined,
    dataYear: year,
  }
  
  return program
}

/**
 * Transform enrollment data and merge into institution
 */
function transformEnrollmentData(
  record: Record<string, string>
): Partial<IPEDSInstitution> {
  const enrollment: Partial<IPEDSInstitution> = {}
  
  if (record.EFTOTLT) {
    enrollment.enrollmentTotal = parseInt(record.EFTOTLT, 10)
  }
  
  if (record.EFTOTLM) {
    enrollment.enrollmentUndergrad = parseInt(record.EFTOTLM, 10)
  }
  
  if (record.EFTOTLG) {
    enrollment.enrollmentGraduate = parseInt(record.EFTOTLG, 10)
  }
  
  // Calculate international percentage if available
  if (record.EFINTLT && record.EFTOTLT) {
    const total = parseInt(record.EFTOTLT, 10)
    const international = parseInt(record.EFINTLT, 10)
    if (total > 0) {
      enrollment.enrollmentInternational = international
      enrollment.enrollmentInternationalPct = (international / total) * 100
    }
  }
  
  return enrollment
}

/**
 * Transform tuition data and merge into institution
 */
function transformTuitionData(
  record: Record<string, string>
): Partial<IPEDSInstitution> {
  const tuition: Partial<IPEDSInstitution> = {}
  
  // Tuition in USD - convert to cents
  if (record.TUITION1) {
    const dollars = parseFloat(record.TUITION1)
    if (!isNaN(dollars)) {
      tuition.tuitionInStateCents = Math.round(dollars * 100)
    }
  }
  
  if (record.TUITION2) {
    const dollars = parseFloat(record.TUITION2)
    if (!isNaN(dollars)) {
      tuition.tuitionOutStateCents = Math.round(dollars * 100)
    }
  }
  
  if (record.FEE1) {
    const dollars = parseFloat(record.FEE1)
    if (!isNaN(dollars)) {
      tuition.feesInStateCents = Math.round(dollars * 100)
    }
  }
  
  if (record.FEE2) {
    const dollars = parseFloat(record.FEE2)
    if (!isNaN(dollars)) {
      tuition.feesOutStateCents = Math.round(dollars * 100)
    }
  }
  
  if (record.ROOM) {
    const dollars = parseFloat(record.ROOM)
    if (!isNaN(dollars)) {
      tuition.roomBoardCents = Math.round(dollars * 100)
    }
  }
  
  return tuition
}

// ============================================================================
// Main Processing Functions
// ============================================================================

/**
 * Process IPEDS data file
 */
export async function processIPEDSFile(
  options: ProcessOptions
): Promise<ProcessResult> {
  const { filePath, type, year, skipValidation = false } = options
  
  const errors: Array<{ row: number; message: string; data?: unknown }> = []
  const warnings: Array<{ row: number; message: string; data?: unknown }> = []
  const records: Array<IPEDSInstitution | IPEDSProgram> = []
  
  try {
    // Parse CSV file
    const rawRecords = await parseIPEDSCSV(filePath)
    
    let processedCount = 0
    let skippedCount = 0
    
    // Transform records based on type
    for (let i = 0; i < rawRecords.length; i++) {
      const row = i + 2 // +2 because CSV is 1-indexed and has header
      const record = rawRecords[i]

      if (!record) {
        skippedCount++
        continue
      }

      try {
        let transformed: IPEDSInstitution | IPEDSProgram | null = null

        switch (type) {
          case 'institutions': {
            transformed = transformInstitutionRecord(record, year)
            break
          }

          case 'programs': {
            transformed = transformProgramRecord(record, year)
            break
          }
          
          case 'tuition': {
            // Tuition data gets merged into institutions
            // This would need to be handled separately in import script
            warnings.push({
              row,
              message: 'Tuition data should be merged with institutions during import',
              data: record,
            })
            continue
          }
          
          case 'enrollment': {
            // Enrollment data gets merged into institutions
            warnings.push({
              row,
              message: 'Enrollment data should be merged with institutions during import',
              data: record,
            })
            continue
          }
        }
        
        if (transformed) {
          // Validate if not skipping
          if (!skipValidation) {
            const validationError = validateRecord(transformed, type)
            if (validationError) {
              errors.push({
                row,
                message: validationError,
                data: record,
              })
              skippedCount++
              continue
            }
          }
          
          records.push(transformed)
          processedCount++
        } else {
          skippedCount++
        }
      } catch (error) {
        errors.push({
          row,
          message: error instanceof Error ? error.message : 'Unknown error',
          data: record,
        })
        skippedCount++
      }
    }
    
    return {
      success: errors.length < rawRecords.length * 0.1, // Success if < 10% errors
      records,
      errors,
      warnings,
      statistics: {
        totalRows: rawRecords.length,
        processedRows: processedCount,
        skippedRows: skippedCount,
        errorRows: errors.length,
      },
    }
  } catch (error) {
    return {
      success: false,
      records: [],
      errors: [{
        row: 0,
        message: error instanceof Error ? error.message : 'Failed to process file',
      }],
      warnings: [],
      statistics: {
        totalRows: 0,
        processedRows: 0,
        skippedRows: 0,
        errorRows: 1,
      },
    }
  }
}

/**
 * Validate a processed record
 */
function validateRecord(
  record: IPEDSInstitution | IPEDSProgram,
  type: string
): string | null {
  if (type === 'institutions') {
    const inst = record as IPEDSInstitution
    if (!inst.unitid || !inst.name || !inst.state) {
      return 'Missing required fields: unitid, name, or state'
    }
    if (!inst.sector || !inst.level) {
      return 'Missing classification: sector or level'
    }
  } else if (type === 'programs') {
    const prog = record as IPEDSProgram
    if (!prog.unitid || !prog.cipCode || !prog.awardLevel) {
      return 'Missing required fields: unitid, cipCode, or awardLevel'
    }
  }
  
  return null
}

/**
 * Merge related datasets (enrollment, tuition into institutions)
 */
export function mergeInstitutionData(
  institutions: IPEDSInstitution[],
  enrollmentData: Array<Record<string, string>>,
  tuitionData: Array<Record<string, string>>
): IPEDSInstitution[] {
  // Create lookup maps
  const enrollmentMap = new Map<string, Partial<IPEDSInstitution>>()
  const tuitionMap = new Map<string, Partial<IPEDSInstitution>>()
  
  // Process enrollment data
  for (const record of enrollmentData) {
    const unitid = record.UNITID?.trim()
    if (unitid) {
      enrollmentMap.set(unitid, transformEnrollmentData(record))
    }
  }
  
  // Process tuition data
  for (const record of tuitionData) {
    const unitid = record.UNITID?.trim()
    if (unitid) {
      tuitionMap.set(unitid, transformTuitionData(record))
    }
  }
  
  // Merge into institutions
  return institutions.map(inst => {
    const enrollment = enrollmentMap.get(inst.unitid)
    const tuition = tuitionMap.get(inst.unitid)
    
    return {
      ...inst,
      ...enrollment,
      ...tuition,
    }
  })
}

