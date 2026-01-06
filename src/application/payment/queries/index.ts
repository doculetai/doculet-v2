/**
 * Payment Queries
 */

// Wallet Queries
export {
  GetWalletByUserIdQuery,
  GetWalletByUserIdHandler,
} from './get-wallet-by-user-id'

export {
  GetWalletBalanceQuery,
  GetWalletBalanceHandler,
} from './get-wallet-balance'

export {
  CheckWalletExistsQuery,
  CheckWalletExistsHandler,
  type WalletExistsResult,
} from './check-wallet-exists'

export {
  CanAffordQuery,
  CanAffordHandler,
  type CanAffordResult,
} from './can-afford'

export {
  CanVerifyQuery,
  CanVerifyHandler,
  type CanVerifyResult,
} from './can-verify'

export {
  GetWalletReservationsQuery,
  GetWalletReservationsHandler,
} from './get-wallet-reservations'

export {
  GetFreeVerificationQuotaQuery,
  GetFreeVerificationQuotaHandler,
} from './get-free-verification-quota'

export {
  GetWalletStatsQuery,
  GetWalletStatsHandler,
} from './get-wallet-stats'

export {
  GetLowBalanceWalletsQuery,
  GetLowBalanceWalletsHandler,
} from './get-low-balance-wallets'

export {
  GetFrozenWalletsQuery,
  GetFrozenWalletsHandler,
} from './get-frozen-wallets'

// Transaction Queries
export {
  GetTransactionByIdQuery,
  GetTransactionByIdHandler,
} from './get-transaction-by-id'

export {
  GetTransactionByReferenceQuery,
  GetTransactionByReferenceHandler,
} from './get-transaction-by-reference'

export {
  GetUserTransactionsQuery,
  GetUserTransactionsHandler,
  type GetUserTransactionsOptions,
} from './get-user-transactions'

export {
  GetRecentTransactionsQuery,
  GetRecentTransactionsHandler,
} from './get-recent-transactions'

export {
  GetTransactionStatsQuery,
  GetTransactionStatsHandler,
} from './get-transaction-stats'

export {
  GetPendingTransactionsQuery,
  GetPendingTransactionsHandler,
} from './get-pending-transactions'

// Subscription Queries
export {
  GetSubscriptionByIdQuery,
  GetSubscriptionByIdHandler,
} from './get-subscription-by-id'

export {
  GetUserSubscriptionQuery,
  GetUserSubscriptionHandler,
} from './get-user-subscription'

export {
  GetSubscriptionStatsQuery,
  GetSubscriptionStatsHandler,
} from './get-subscription-stats'

export {
  GetAvailablePlansQuery,
  GetAvailablePlansHandler,
} from './get-available-plans'

export {
  CheckHasSubscriptionQuery,
  CheckHasSubscriptionHandler,
  type HasSubscriptionResult,
} from './check-has-subscription'

export {
  GetExpiringSubscriptionsQuery,
  GetExpiringSubscriptionsHandler,
} from './get-expiring-subscriptions'

export {
  CheckVerificationEligibilityQuery,
  CheckVerificationEligibilityHandler,
} from './check-verification-eligibility'

// Payment Queries
export {
  GetPaymentByReferenceQuery,
  GetPaymentByReferenceHandler,
} from './get-payment-by-reference'

export {
  GetUserPaymentsQuery,
  GetUserPaymentsHandler,
  type GetUserPaymentsOptions,
  type PaginatedPaymentsDTO,
} from './get-user-payments'

export {
  GetPaymentStatsQuery,
  GetPaymentStatsHandler,
  type PaymentStatsDTO,
} from './get-payment-stats'

// Credit Queries
export {
  GetUserCreditsQuery,
  GetUserCreditsHandler,
} from './get-user-credits'

export {
  GetCreditBalanceQuery,
  GetCreditBalanceHandler,
  type CreditBalanceResult,
} from './get-credit-balance'

export {
  GetCreditHistoryQuery,
  GetCreditHistoryHandler,
  type GetCreditHistoryOptions,
} from './get-credit-history'

export {
  GetExpiringCreditsQuery,
  GetExpiringCreditsHandler,
} from './get-expiring-credits'

// Credit Package Queries
export {
  GetCreditPackagesQuery,
  GetCreditPackagesHandler,
} from './get-credit-packages'

export {
  GetCreditPackageQuery,
  GetCreditPackageHandler,
} from './get-credit-package'

// Mappers
export * from './wallet-mappers'
export * from './transaction-mappers'
export * from './subscription-mappers'
export * from './credit-mappers'
export * from './credit-package-mappers'
