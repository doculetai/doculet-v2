/**
 * Mono Anti-Corruption Layer
 *
 * Provides translation between Mono API responses and domain models.
 * Protects the domain from external API changes.
 */

export * from './external-types'
export {
  MonoTranslator,
  type BankAccountDetailsDTO,
  type StatementTransactionDTO,
  type StatementResponseDTO,
} from './mono-translator'
