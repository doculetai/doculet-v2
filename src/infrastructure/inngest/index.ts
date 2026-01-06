/**
 * Inngest Infrastructure Index
 *
 * Exports the Inngest client, events, and functions for use
 * throughout the application.
 */

export { inngest, type InngestClient } from './client'
export { INNGEST_EVENT_MAPPING, type InngestEvents } from './events'
export { inngestFunctions } from './functions'
