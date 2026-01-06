#!/usr/bin/env tsx
/**
 * IPEDS Data Import Script
 * 
 * Downloads, processes, and imports NCES IPEDS data into the database
 * 
 * Usage:
 *   npm run import-ipeds -- --year 2024 --datasets institutions,programs
 *   npm run import-ipeds -- --year 2024 --all
 *   npm run import-ipeds -- --url https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx?sid=...
 */

import { program } from 'commander'
import { downloadIPEDSData, downloadFromIPEDSUrl } from '../src/infrastructure/ipeds/downloader'
import { processIPEDSFile, mergeInstitutionData } from '../src/infrastructure/ipeds/processor'
import { IPEDSRepository } from '../src/infrastructure/persistence/ipeds-repository'
import { createAdminClient } from '../src/infrastructure/persistence/supabase/client'
import { promises as fs } from 'fs'
import path from 'path'
import type { IPEDSInstitution, IPEDSProgram, IPEDSImportType, IPEDSImportStatus } from '../src/infrastructure/ipeds/types'

// ============================================================================
// Types
// ============================================================================

interface ImportOptions {
  year?: number
  datasets?: string[]
  all?: boolean
  url?: string
  skipDownload?: boolean
  outputJson?: boolean
}

// ============================================================================
// Helper Functions
// ============================================================================

function getCurrentYear(): number {
  return new Date().getFullYear()
}

function parseDatasets(datasetsStr: string): Array<'institutions' | 'programs' | 'tuition' | 'enrollment'> {
  const valid = ['institutions', 'programs', 'tuition', 'enrollment']
  const datasets = datasetsStr.split(',').map(d => d.trim().toLowerCase())
  
  const invalid = datasets.filter(d => !valid.includes(d))
  if (invalid.length > 0) {
    throw new Error(`Invalid datasets: ${invalid.join(', ')}. Valid: ${valid.join(', ')}`)
  }
  
  return datasets as Array<'institutions' | 'programs' | 'tuition' | 'enrollment'>
}

async function createImportRecord(
  repository: IPEDSRepository,
  type: IPEDSImportType,
  year: number,
  sourceUrl?: string,
  sourceFile?: string
): Promise<string> {
  // Note: This would require adding a method to IPEDSRepository to create import records
  // For now, we'll log it
  console.log(`[Import] Creating import record: ${type} (${year})`)
  return 'import-id-placeholder'
}

async function updateImportRecord(
  repository: IPEDSRepository,
  importId: string,
  status: IPEDSImportStatus,
  stats: {
    imported?: number
    updated?: number
    failed?: number
    errors?: Array<{ message: string }>
    warnings?: Array<{ message: string }>
  }
): Promise<void> {
  console.log(`[Import] Updating import record: ${importId} -> ${status}`, stats)
}

// ============================================================================
// Import Functions
// ============================================================================

async function importInstitutions(
  repository: IPEDSRepository,
  filePath: string,
  year: number
): Promise<{ imported: number; updated: number; failed: number; errors: Array<{ message: string }> }> {
  console.log(`[Import] Processing institutions from ${filePath}...`)
  
  const result = await processIPEDSFile({
    filePath,
    type: 'institutions',
    year,
  })
  
  if (!result.success) {
    console.error(`[Import] Processing failed with ${result.errors.length} errors`)
  }
  
  const institutions = result.records as IPEDSInstitution[]
  
  console.log(`[Import] Processed ${institutions.length} institutions`)
  console.log(`[Import] Errors: ${result.errors.length}, Warnings: ${result.warnings.length}`)
  
  // Upsert to database
  if (institutions.length > 0) {
    console.log(`[Import] Upserting ${institutions.length} institutions to database...`)
    
    // Batch in chunks of 1000
    const chunkSize = 1000
    let imported = 0
    let updated = 0
    let failed = 0
    
    for (let i = 0; i < institutions.length; i += chunkSize) {
      const chunk = institutions.slice(i, i + chunkSize)
      try {
        await repository.upsertInstitutions(chunk)
        imported += chunk.length
        console.log(`[Import] Processed ${Math.min(i + chunkSize, institutions.length)}/${institutions.length} institutions`)
      } catch (error) {
        failed += chunk.length
        console.error(`[Import] Failed to upsert chunk:`, error)
      }
    }
    
    return {
      imported,
      updated: 0, // Upsert doesn't distinguish, but we could query before/after
      failed,
      errors: result.errors.map(e => ({ message: e.message })),
    }
  }
  
  return {
    imported: 0,
    updated: 0,
    failed: result.errors.length,
    errors: result.errors.map(e => ({ message: e.message })),
  }
}

async function importPrograms(
  repository: IPEDSRepository,
  filePath: string,
  year: number
): Promise<{ imported: number; updated: number; failed: number; errors: Array<{ message: string }> }> {
  console.log(`[Import] Processing programs from ${filePath}...`)
  
  const result = await processIPEDSFile({
    filePath,
    type: 'programs',
    year,
  })
  
  if (!result.success) {
    console.error(`[Import] Processing failed with ${result.errors.length} errors`)
  }
  
  const programs = result.records as IPEDSProgram[]
  
  console.log(`[Import] Processed ${programs.length} programs`)
  console.log(`[Import] Errors: ${result.errors.length}, Warnings: ${result.warnings.length}`)
  
  // Upsert to database
  if (programs.length > 0) {
    console.log(`[Import] Upserting ${programs.length} programs to database...`)
    
    const chunkSize = 1000
    let imported = 0
    let failed = 0
    
    for (let i = 0; i < programs.length; i += chunkSize) {
      const chunk = programs.slice(i, i + chunkSize)
      try {
        await repository.upsertPrograms(chunk)
        imported += chunk.length
        console.log(`[Import] Processed ${Math.min(i + chunkSize, programs.length)}/${programs.length} programs`)
      } catch (error) {
        failed += chunk.length
        console.error(`[Import] Failed to upsert chunk:`, error)
      }
    }
    
    return {
      imported,
      updated: 0,
      failed,
      errors: result.errors.map(e => ({ message: e.message })),
    }
  }
  
  return {
    imported: 0,
    updated: 0,
    failed: result.errors.length,
    errors: result.errors.map(e => ({ message: e.message })),
  }
}

async function generateJsonFiles(
  repository: IPEDSRepository,
  outputDir: string = path.join(process.cwd(), 'public', 'data')
): Promise<void> {
  console.log(`[Import] Generating JSON files in ${outputDir}...`)
  
  await fs.mkdir(outputDir, { recursive: true })
  
  // Get all institutions for latest year
  const latestYear = await repository.getLatestDataYear()
  if (!latestYear) {
    console.warn('[Import] No data year found, skipping JSON generation')
    return
  }
  
  console.log(`[Import] Fetching institutions for year ${latestYear}...`)
  
  // Fetch institutions (we'll need to add a method to get all, or use search with empty query)
  const institutions: IPEDSInstitution[] = []
  // For now, we'll use search with a very broad query
  // In production, you might want to add a getAll method to the repository
  
  const institutionsFile = path.join(outputDir, 'ipeds-institutions.json')
  await fs.writeFile(
    institutionsFile,
    JSON.stringify(institutions, null, 2),
    'utf-8'
  )
  
  console.log(`[Import] Generated ${institutionsFile}`)
}

// ============================================================================
// Main Import Function
// ============================================================================

async function runImport(options: ImportOptions): Promise<void> {
  const startTime = Date.now()
  
  console.log('[Import] Starting IPEDS data import...')
  console.log('[Import] Options:', options)
  
  // Create repository with admin client
  const adminClient = createAdminClient()
  const repository = new IPEDSRepository(adminClient)
  
  const year = options.year || getCurrentYear()
  const datasets = options.all
    ? ['institutions', 'programs', 'tuition', 'enrollment']
    : options.datasets
    ? parseDatasets(options.datasets.join(','))
    : ['institutions', 'programs']
  
  const downloadDir = path.join(process.cwd(), 'data', 'ipeds', 'downloads')
  await fs.mkdir(downloadDir, { recursive: true })
  
  // Download data
  let downloadedFiles: Array<{ type: string; path: string; size: number }> = []
  
  if (!options.skipDownload) {
    if (options.url) {
      console.log(`[Import] Downloading from URL: ${options.url}`)
      const result = await downloadFromIPEDSUrl(options.url, downloadDir)
      if (result.success) {
        downloadedFiles = result.files
      } else {
        throw new Error(`Download failed: ${result.errors?.join(', ')}`)
      }
    } else {
      console.log(`[Import] Downloading IPEDS data for year ${year}...`)
      const result = await downloadIPEDSData({
        year,
        datasets: datasets as any,
        outputDir: downloadDir,
      })
      
      if (!result.success) {
        throw new Error(`Download failed: ${result.errors?.join(', ')}`)
      }
      
      downloadedFiles = result.files
    }
  } else {
    // Use existing files
    console.log('[Import] Skipping download, using existing files...')
    for (const dataset of datasets) {
      const filePath = path.join(downloadDir, `${dataset}_${year}.csv`)
      try {
        const stats = await fs.stat(filePath)
        downloadedFiles.push({
          type: dataset,
          path: filePath,
          size: stats.size,
        })
      } catch {
        console.warn(`[Import] File not found: ${filePath}`)
      }
    }
  }
  
  // Process and import each dataset
  for (const file of downloadedFiles) {
    const importId = await createImportRecord(
      repository,
      file.type as IPEDSImportType,
      year,
      options.url,
      file.path
    )
    
    try {
      await updateImportRecord(repository, importId, 'processing', {})
      
      let stats
      
      if (file.type === 'institutions') {
        stats = await importInstitutions(repository, file.path, year)
      } else if (file.type === 'programs') {
        stats = await importPrograms(repository, file.path, year)
      } else {
        console.log(`[Import] Skipping ${file.type} (merge with institutions during import)`)
        continue
      }
      
      await updateImportRecord(repository, importId, 'completed', stats)
      console.log(`[Import] ✓ ${file.type}: ${stats.imported} imported, ${stats.failed} failed`)
    } catch (error) {
      await updateImportRecord(repository, importId, 'failed', {
        errors: [{ message: error instanceof Error ? error.message : String(error) }],
      })
      console.error(`[Import] ✗ ${file.type} failed:`, error)
    }
  }
  
  // Generate JSON files if requested
  if (options.outputJson) {
    await generateJsonFiles(repository)
  }
  
  const duration = ((Date.now() - startTime) / 1000).toFixed(2)
  console.log(`[Import] ✓ Import completed in ${duration}s`)
}

// ============================================================================
// CLI
// ============================================================================

program
  .name('import-ipeds')
  .description('Import NCES IPEDS data into database')
  .option('-y, --year <year>', 'Data year (default: current year)', parseInt)
  .option('-d, --datasets <datasets>', 'Comma-separated datasets: institutions,programs,tuition,enrollment')
  .option('-a, --all', 'Import all datasets')
  .option('-u, --url <url>', 'Download from IPEDS URL')
  .option('--skip-download', 'Skip download, use existing files')
  .option('--output-json', 'Generate JSON files for static access')
  .action(async (options) => {
    try {
      await runImport(options)
      process.exit(0)
    } catch (error) {
      console.error('[Import] Fatal error:', error)
      process.exit(1)
    }
  })

program.parse()

