/**
 * CQRS (Command Query Responsibility Segregation) Exports
 */

// Command pattern
export type { ICommand, ICommandHandler } from './command'
export { BaseCommand } from './command'

// Query pattern
export type { IQuery, IQueryHandler, PaginationOptions, PaginatedResult } from './query'
export { BaseQuery } from './query'

// Mediator pattern
export type { IMediator, CommandHandlerFactory, QueryHandlerFactory } from './mediator'
export { SimpleMediator, createMediator } from './mediator'
