/**
 * Sponsorship Domain Module
 *
 * This module contains the domain layer for the Sponsorship bounded context.
 * It includes:
 * - Aggregates: Sponsorship, SponsorInvitation, Attestation
 * - Value Objects: Status types, relationship types, commitment values
 * - Domain Events: State change notifications
 * - Repository Interfaces: Persistence contracts
 * - Policies: Business rules for eligibility and expiration
 */

export * from './aggregates'
export * from './value-objects'
export * from './events'
export * from './errors'
export * from './repositories'
export * from './policies'
