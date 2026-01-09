/**
 * IPEDS Data Downloader
 * 
 * Downloads IPEDS data files from NCES (CSV/Excel formats)
 */

import { promises as fs } from 'fs'
import path from 'path'
import { createWriteStream } from 'fs'
import type { IPEDSDataSource, DownloadProgress } from './types'

// ============================================================================
// Constants
// ============================================================================

const IPEDS_BASE_URL = 'https://nces.ed.gov/ipeds/datacenter'
const DOWNLOAD_DIR = path.join(process.cwd(), 'data', 'ipeds', 'downloads')
const MAX_RETRIES = 3
const RETRY_DELAY_MS = 2000

// ============================================================================
// Types
// ============================================================================

export interface DownloadOptions {
  year?: number
  datasets?: Array<'institutions' | 'programs' | 'tuition' | 'enrollment'>
  outputDir?: string
  onProgress?: (progress: DownloadProgress) => void
}

export interface DownloadResult {
  success: boolean
  files: Array<{
    type: string
    path: string
    size: number
  }>
  errors?: string[]
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Ensure download directory exists
 */
async function ensureDownloadDir(dir: string): Promise<void> {
  try {
    await fs.mkdir(dir, { recursive: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw error
    }
  }
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Get current academic year (IPEDS data is typically for previous academic year)
 */
function getCurrentIPEDSYear(): number {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1 // 1-12
  
  // IPEDS data for academic year is typically released in spring
  // So 2024 data (for 2023-2024 academic year) is available in 2024
  // Default to previous year if before May
  return month < 5 ? year - 1 : year
}

// ============================================================================
// Data Source URLs
// ============================================================================

/**
 * Get IPEDS data source URLs for a given year
 */
function getIPEDSSources(year: number): IPEDSDataSource[] {
  const _yearStr = year.toString()

  return [
    {
      type: 'institutions',
      year,
      url: `${IPEDS_BASE_URL}/DataFiles.aspx?gotoReportId=7&fromIpeds=true`,
      format: 'csv',
      description: 'Institutional Characteristics (HD)',
    },
    {
      type: 'programs',
      year,
      url: `${IPEDS_BASE_URL}/DataFiles.aspx?gotoReportId=9&fromIpeds=true`,
      format: 'csv',
      description: 'Completions by CIP Code',
    },
    {
      type: 'tuition',
      year,
      url: `${IPEDS_BASE_URL}/DataFiles.aspx?gotoReportId=7&fromIpeds=true`,
      format: 'csv',
      description: 'Institutional Characteristics - Tuition and Fees (IC)',
    },
    {
      type: 'enrollment',
      year,
      url: `${IPEDS_BASE_URL}/DataFiles.aspx?gotoReportId=9&fromIpeds=true`,
      format: 'csv',
      description: 'Fall Enrollment (EF)',
    },
  ]
}

/**
 * Parse IPEDS URL to extract direct download link
 * IPEDS URLs often require session parameters - this extracts them
 */
function parseIPEDSDataUrl(url: string): { sessionId?: string; reportTypeId?: string } | null {
  try {
    const urlObj = new URL(url)
    const sessionId = urlObj.searchParams.get('sid') || undefined
    const reportTypeId = urlObj.searchParams.get('rtid') || undefined
    
    if (sessionId || reportTypeId) {
      return { sessionId, reportTypeId }
    }
    return null
  } catch {
    return null
  }
}

/**
 * Build direct download URL from IPEDS session
 * Note: This is a placeholder - actual implementation would need
 * to handle NCES authentication/session management
 */
function buildDownloadUrl(
  type: string,
  year: number,
  sessionId?: string,
  reportTypeId?: string
): string {
  // IPEDS direct download URLs typically follow this pattern:
  // https://nces.ed.gov/ipeds/datacenter/data/{YEAR}/{FILE}.csv
  
  const fileMap: Record<string, string> = {
    institutions: 'HD',
    programs: 'C',
    tuition: 'IC',
    enrollment: 'EF',
  }
  
  const fileCode = fileMap[type] || type
  
  if (sessionId && reportTypeId) {
    // Use session-based URL if available
    return `${IPEDS_BASE_URL}/DataFiles.aspx?sid=${sessionId}&rtid=${reportTypeId}`
  }
  
  // Fallback to standard pattern (may require authentication)
  return `${IPEDS_BASE_URL}/data/${year}/${fileCode}_${year}.csv`
}

// ============================================================================
// Download Functions
// ============================================================================

/**
 * Download a single file with retry logic
 */
async function downloadFile(
  url: string,
  outputPath: string,
  onProgress?: (progress: DownloadProgress) => void
): Promise<void> {
  let lastError: Error | null = null
  
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(300000), // 5 minute timeout
      })
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const contentLength = response.headers.get('content-length')
      const totalBytes = contentLength ? parseInt(contentLength, 10) : undefined
      
      if (!response.body) {
        throw new Error('Response body is null')
      }
      
      const reader = response.body.getReader()
      const writer = createWriteStream(outputPath)
      let bytesDownloaded = 0
      
      // Report initial progress
      if (onProgress) {
        onProgress({
          bytesDownloaded: 0,
          totalBytes,
          percentage: 0,
          status: 'downloading',
        })
      }
      
      while (true) {
        const { done, value } = await reader.read()
        
        if (done) break
        
        writer.write(value)
        bytesDownloaded += value.length
        
        if (onProgress) {
          onProgress({
            bytesDownloaded,
            totalBytes,
            percentage: totalBytes ? (bytesDownloaded / totalBytes) * 100 : undefined,
            status: 'downloading',
          })
        }
      }
      
      writer.end()
      
      // Wait for write to complete
      await new Promise<void>((resolve, reject) => {
        writer.on('finish', resolve)
        writer.on('error', reject)
      })
      
      if (onProgress) {
        onProgress({
          bytesDownloaded,
          totalBytes,
          percentage: 100,
          status: 'completed',
        })
      }
      
      return // Success
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      if (attempt < MAX_RETRIES) {
        // Wait before retry with exponential backoff
        await sleep(RETRY_DELAY_MS * Math.pow(2, attempt - 1))
        continue
      }
    }
  }
  
  // All retries failed
  if (onProgress) {
    onProgress({
      bytesDownloaded: 0,
      status: 'failed',
      error: lastError?.message || 'Download failed after retries',
    })
  }
  
  throw lastError || new Error('Download failed')
}

/**
 * Download IPEDS data files
 */
export async function downloadIPEDSData(
  options: DownloadOptions = {}
): Promise<DownloadResult> {
  const {
    year = getCurrentIPEDSYear(),
    datasets = ['institutions', 'programs', 'tuition', 'enrollment'],
    outputDir = DOWNLOAD_DIR,
    onProgress,
  } = options
  
  // Ensure output directory exists
  await ensureDownloadDir(outputDir)
  
  // Get data sources
  const sources = getIPEDSSources(year).filter(source => 
    datasets.includes(source.type as any)
  )
  
  const downloadedFiles: Array<{ type: string; path: string; size: number }> = []
  const errors: string[] = []
  
  // Download each dataset
  for (const source of sources) {
    try {
      const filename = `${source.type}_${year}.${source.format}`
      const outputPath = path.join(outputDir, filename)
      
      // Download file
      await downloadFile(source.url, outputPath, (progress) => {
        if (onProgress) {
          onProgress({
            ...progress,
            // Add type info to progress
          } as DownloadProgress & { type?: string })
        }
      })
      
      // Get file size
      const stats = await fs.stat(outputPath)
      downloadedFiles.push({
        type: source.type,
        path: outputPath,
        size: stats.size,
      })
      
      console.info(`[IPEDS Downloader] Downloaded ${source.type} (${year}): ${filename} (${stats.size} bytes)`)
    } catch (error) {
      const errorMsg = `Failed to download ${source.type}: ${error instanceof Error ? error.message : String(error)}`
      errors.push(errorMsg)
      console.error(`[IPEDS Downloader] ${errorMsg}`)
    }
  }
  
  return {
    success: errors.length === 0,
    files: downloadedFiles,
    errors: errors.length > 0 ? errors : undefined,
  }
}

/**
 * Download IPEDS data from a parsed URL
 * Extracts session/report IDs from IPEDS data center URLs
 */
export async function downloadFromIPEDSUrl(
  url: string,
  outputDir: string = DOWNLOAD_DIR,
  onProgress?: (progress: DownloadProgress) => void
): Promise<DownloadResult> {
  const parsed = parseIPEDSDataUrl(url)
  
  if (!parsed) {
    throw new Error('Invalid IPEDS URL format')
  }
  
  // Determine data type from URL path
  const urlObj = new URL(url)
  let dataType = 'institutions' // Default
  
  if (urlObj.pathname.includes('cipcode')) {
    dataType = 'programs'
  } else if (urlObj.pathname.includes('datacenter')) {
    // Try to infer from report type ID
    // This would need to be enhanced based on actual IPEDS URL patterns
    dataType = 'institutions'
  }
  
  const year = getCurrentIPEDSYear()
  const downloadUrl = buildDownloadUrl(dataType, year, parsed.sessionId, parsed.reportTypeId)
  
  await ensureDownloadDir(outputDir)
  
  const filename = `${dataType}_${year}_from_url.${parsed.reportTypeId || 'csv'}`
  const outputPath = path.join(outputDir, filename)
  
  try {
    await downloadFile(downloadUrl, outputPath, onProgress)
    
    const stats = await fs.stat(outputPath)
    
    return {
      success: true,
      files: [{
        type: dataType,
        path: outputPath,
        size: stats.size,
      }],
    }
  } catch (error) {
    return {
      success: false,
      files: [],
      errors: [error instanceof Error ? error.message : String(error)],
    }
  }
}

/**
 * Get available IPEDS data years
 * Returns list of years for which IPEDS data is available
 */
export async function getAvailableIPEDSYears(): Promise<number[]> {
  // IPEDS typically has data going back to ~1980
  // Latest data is usually 1-2 years behind current year
  const currentYear = new Date().getFullYear()
  const years: number[] = []
  
  // Generate list from 2020 to current year (most relevant)
  for (let year = 2020; year <= currentYear; year++) {
    years.push(year)
  }
  
  return years.reverse() // Most recent first
}

