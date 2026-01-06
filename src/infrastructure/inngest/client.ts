/**
 * Inngest Client Configuration
 *
 * Provides the main Inngest client instance for the application.
 * This client is used to create functions and send events.
 *
 * Environment Variables:
 * - INNGEST_EVENT_KEY: Required in production to send events
 * - INNGEST_SIGNING_KEY: Required in production for webhook verification
 *
 * @see https://www.inngest.com/docs/sdk/typescript-client
 */

import { Inngest, EventSchemas } from 'inngest'
import type { InngestEvents } from './events'

/**
 * Inngest client for doculet-v2
 *
 * Used for:
 * - Creating durable functions that process domain events
 * - Sending events to trigger functions
 * - Managing retries and error handling
 *
 * In development: Events sent to local dev server (localhost:8288)
 * In production: Events sent to Inngest Cloud with INNGEST_EVENT_KEY
 */
export const inngest = new Inngest({
  id: 'doculet-v2',
  schemas: new EventSchemas().fromRecord<InngestEvents>(),
  // Event key is automatically read from INNGEST_EVENT_KEY env var
})

export type InngestClient = typeof inngest
