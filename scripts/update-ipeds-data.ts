#!/usr/bin/env tsx
/**
 * IPEDS Data Update Script
 * 
 * Yearly maintenance script to download and update IPEDS data
 * 
 * Usage:
 *   npm run update:ipeds
 *   npm run update:ipeds -- --year 2024
 *   npm run update:ipeds -- --dry-run
 */

import { program } from 'commander'
import { downloadIPEDSData, getAvailableIPEDSYears } from '../src/infrastructure/ipeds/downloader'
import { IPEDSRepository } from '../src/infrastructure/persistence/ipeds-repository'
import { createAdminClient } from '../src/infrastructure/persistence/supabase/client'
import { promises as fs } from 'fs'
import path from 'path'

// ============================================================================
// Types
// ============================================================================

interface UpdateOptions {
  year?: number
  dryRun?: boolean
  skipDownload?: boolean
  outputJson?: boolean
}

// ============================================================================
// Helper Functions
// ============================================================================

function getCurrentYear(): number {
  return new Date().getFullYear()
}

async function checkDataFreshness(repository: IPEDSRepository): Promise<{
  latestYear: number | null
  isStale: boolean
  recommendedYear: number
}> {
  const latestYear = await repository.getLatestDataYear()
  const currentYear = getCurrentYear()
  const recommendedYear = currentYear // IPEDS data is typically available for previous academic year
  
  // Consider data stale if it's more than 1 year old
  const isStale = !latestYear || latestYear < currentYear - 1
  
  return {
    latestYear,
    isStale,
    recommendedYear,
  }
}

async function generateDataQualityReport(repository: IPEDSRepository, year: number): Promise<void> {
  console.log(`[Update] Generating data quality report for year ${year}...`)
  
  // This would query the database and generate statistics
  // For now, we'll just log a placeholder
  console.log(`[Update] Data quality report would be generated here`)
}

// ============================================================================
// Main Update Function
// ============================================================================

async function runUpdate(options: UpdateOptions): Promise<void> {
  const startTime = Date.now()
  
  console.log('[Update] Starting IPEDS data update...')
  console.log('[Update] Options:', options)
  
  // Create repository
  const adminClient = createAdminClient()
  const repository = new IPEDSRepository(adminClient)
  
  // Check data freshness
  const freshness = await checkDataFreshness(repository)
  
  console.log(`[Update] Current data year: ${freshness.latestYear || 'none'}`)
  console.log(`[Update] Data is ${freshness.isStale ? 'STALE' : 'fresh'}`)
  console.log(`[Update] Recommended year: ${freshness.recommendedYear}`)
  
  const year = options.year || freshness.recommendedYear
  
  if (options.dryRun) {
    console.log(`[Update] DRY RUN: Would update to year ${year}`)
    console.log(`[Update] Available years:`, await getAvailableIPEDSYears())
    return
  }
  
  // Check if data for this year already exists
  if (freshness.latestYear === year && !freshness.isStale) {
    console.log(`[Update] Data for year ${year} already exists and is current`)
    console.log(`[Update] Skipping update`)
    return
  }
  
  // Import data using the import script logic
  // In a real implementation, we'd call the import functions directly
  console.log(`[Update] Updating to year ${year}...`)
  console.log(`[Update] Run 'npm run import:ipeds -- --year ${year} --all' to import data`)
  
  // Generate data quality report
  if (options.outputJson) {
    await generateDataQualityReport(repository, year)
  }
  
  const duration = ((Date.now() - startTime) / 1000).toFixed(2)
  console.log(`[Update] ✓ Update check completed in ${duration}s`)
  console.log(`[Update] Next steps:`)
  console.log(`[Update]   1. Run: npm run import:ipeds -- --year ${year} --all`)
  console.log(`[Update]   2. Verify data quality`)
  console.log(`[Update]   3. Generate JSON files: npm run import:ipeds -- --year ${year} --output-json`)
}

// ============================================================================
// CLI
// ============================================================================

program
  .name('update-ipeds')
  .description('Check and update NCES IPEDS data')
  .option('-y, --year <year>', 'Target year (default: recommended year)', parseInt)
  .option('--dry-run', 'Show what would be updated without making changes')
  .option('--skip-download', 'Skip download, use existing files')
  .option('--output-json', 'Generate JSON files after update')
  .action(async (options) => {
    try {
      await runUpdate(options)
      process.exit(0)
    } catch (error) {
      console.error('[Update] Fatal error:', error)
      process.exit(1)
    }
  })

program.parse()

