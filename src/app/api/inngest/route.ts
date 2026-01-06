/**
 * Inngest API Route
 *
 * Serves the Inngest functions and handles incoming events.
 * This endpoint is used by Inngest to discover and invoke functions.
 *
 * @see https://www.inngest.com/docs/sdk/serve
 */

import { serve } from 'inngest/next'
import { inngest, inngestFunctions } from '@/infrastructure/inngest'

/**
 * Inngest request handlers
 *
 * - GET: Returns function metadata (for Inngest discovery)
 * - POST: Receives events and function invocations
 * - PUT: Handles sync requests from Inngest
 */
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: inngestFunctions,
})
