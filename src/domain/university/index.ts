/**
 * University Domain Module
 *
 * This module contains the domain layer for the University bounded context.
 * It handles university applications, programs, and student enrollments.
 *
 * Includes:
 * - Aggregates: Application, Enrollment
 * - Entities: Program, ApplicationNote, ExpectedStudent
 * - Value Objects: IDs, statuses, types, requirements
 * - Domain Events: Application and Enrollment lifecycle events
 * - Repository Interfaces: Persistence contracts
 */

export * from './aggregates'
export * from './entities'
export * from './value-objects'
export * from './events'
export * from './errors'
export * from './repositories'
