/**
 * Next.js Instrumentation
 *
 * This file is automatically executed once when the Next.js server starts.
 * Used to bootstrap domain event infrastructure.
 *
 * @see https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */

export async function register() {
  // Only run on Node.js runtime (not Edge)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Import event infrastructure
    const { registerAllEventHandlers, setEventStore, createEventStore } = await import(
      '@/infrastructure/events'
    )

    // Configure event store based on environment
    setEventStore(createEventStore())

    // Register all domain event handlers
    registerAllEventHandlers()

    console.warn('[Instrumentation] Event infrastructure initialized')
  }
}
