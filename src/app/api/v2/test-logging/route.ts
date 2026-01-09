/**
 * Test Logging Endpoint
 * 
 * GET /api/v2/test-logging - Test that logging is working
 */

import { NextRequest, NextResponse } from 'next/server'
import { createConsoleLogger } from '@/infrastructure/logging'

export async function GET(_req: NextRequest) {
  const logger = createConsoleLogger({ operation: 'TestLogging' })
  
  // Test all log levels
  logger.debug('DEBUG: This is a debug message')
  logger.info('INFO: This is an info message')
  logger.warn('WARN: This is a warning message')
  logger.error('ERROR: This is an error message (test)', new Error('Test error'))
  
  // Also log directly to console to ensure visibility
  console.log('========================================')
  console.log('DIRECT CONSOLE.LOG TEST')
  console.log('If you see this, console logging works!')
  console.log('========================================')
  
  return NextResponse.json({
    success: true,
    message: 'Check your terminal for logs',
    timestamp: new Date().toISOString(),
  })
}

