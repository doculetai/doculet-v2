/**
 * Wallet Aggregate Root Tests
 *
 * Comprehensive tests for the Wallet aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - State transitions are enforced
 * - Invariants are enforced
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Wallet } from '../wallet'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { CreditAmount } from '../../value-objects/credit-amount'
import { TransactionType } from '../../value-objects/transaction-type'
import {
  WalletCreatedEvent,
  WalletFundedEvent,
  WalletDebitedEvent,
  CreditsReservedEvent,
} from '../../events/wallet-events'
import { Result } from '@/domain/shared/types'

describe('Wallet', () => {
  let validUserId: UserId

  beforeEach(() => {
    validUserId = UserId.generate()
  })

  describe('create factory method', () => {
    it('should create active wallet with zero balance', () => {
      const wallet = Wallet.create({
        userId: validUserId,
      }).value

      expect(wallet.isActive).toBe(true)
      expect(wallet.totalBalance.isZero()).toBe(true)
      expect(wallet.availableBalance.isZero()).toBe(true)
    })

    it('should create wallet with initial balance', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 10000, // 100 NGN
      }).value

      expect(wallet.totalBalance.kobo).toBe(10000)
      expect(wallet.availableBalance.kobo).toBe(10000)
    })

    it('should raise WalletCreatedEvent on creation', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 5000,
      }).value

      const events = wallet.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(WalletCreatedEvent)
    })
  })

  describe('fundWallet', () => {
    it('should fund active wallet', () => {
      const wallet = Wallet.create({
        userId: validUserId,
      }).value
      wallet.clearDomainEvents()

      const result = wallet.fundWallet(10000, 'Payment', 'txn_123')

      expect(Result.isOk(result)).toBe(true)
      expect(wallet.availableBalance.kobo).toBe(10000)
      expect(wallet.totalBalance.kobo).toBe(10000)

      const events = wallet.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const fundedEvent = events.find((e) => e instanceof WalletFundedEvent)
      expect(fundedEvent).toBeDefined()
    })

    it('should reject funding frozen wallet', () => {
      const wallet = Wallet.create({
        userId: validUserId,
      }).value
      wallet.freeze('Suspicious activity')
      wallet.clearDomainEvents()

      const result = wallet.fundWallet(10000, 'Payment', 'txn_123')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should accumulate balance on multiple fundings', () => {
      const wallet = Wallet.create({
        userId: validUserId,
      }).value

      wallet.fundWallet(5000, 'Payment 1', 'txn_1')
      wallet.fundWallet(3000, 'Payment 2', 'txn_2')

      expect(wallet.availableBalance.kobo).toBe(8000)
      expect(wallet.totalBalance.kobo).toBe(8000)
    })
  })

  describe('debitWallet', () => {
    it('should debit credits from active wallet', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 10000,
      }).value
      wallet.clearDomainEvents()

      const result = wallet.debitWallet(
        3000,
        'Verification fee',
        TransactionType.debit().value,
        'txn_123'
      )

      expect(Result.isOk(result)).toBe(true)
      expect(wallet.availableBalance.kobo).toBe(7000)

      const events = wallet.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const debitedEvent = events.find((e) => e instanceof WalletDebitedEvent)
      expect(debitedEvent).toBeDefined()
    })

    it('should reject debiting more than available', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 1000,
      }).value

      const result = wallet.debitWallet(
        2000,
        'Verification fee',
        TransactionType.debit().value,
        'txn_123'
      )

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject debiting from frozen wallet', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 10000,
      }).value
      wallet.freeze('Suspicious activity')
      wallet.clearDomainEvents()

      const result = wallet.debitWallet(
        1000,
        'Verification fee',
        TransactionType.debit().value,
        'txn_123'
      )

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('reserveCredits', () => {
    it('should reserve credits for pending operation', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 10000,
      }).value
      wallet.clearDomainEvents()

      const result = wallet.reserveCredits(
        5000,
        'Verification reservation',
        'verification',
        'verification_123',
        30 // 30 minutes
      )

      expect(Result.isOk(result)).toBe(true)
      expect(wallet.availableBalance.kobo).toBe(5000)
      expect(wallet.reservedBalance.kobo).toBe(5000)
      expect(wallet.totalBalance.kobo).toBe(10000) // Total unchanged

      const events = wallet.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const reservedEvent = events.find((e) => e instanceof CreditsReservedEvent)
      expect(reservedEvent).toBeDefined()
    })

    it('should reject reserving more than available', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 1000,
      }).value

      const result = wallet.reserveCredits(
        2000,
        'Verification reservation',
        'verification',
        'verification_123'
      )

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('freeze and unfreeze', () => {
    it('should freeze active wallet', () => {
      const wallet = Wallet.create({
        userId: validUserId,
      }).value
      wallet.clearDomainEvents()

      wallet.freeze('Suspicious activity')

      expect(wallet.isFrozen).toBe(true)
      expect(wallet.frozenReason).toBe('Suspicious activity')
      expect(wallet.frozenAt).toBeDefined()
    })

    it('should unfreeze frozen wallet', () => {
      const wallet = Wallet.create({
        userId: validUserId,
      }).value
      wallet.freeze('Suspicious activity')
      wallet.clearDomainEvents()

      wallet.unfreeze()

      expect(wallet.isActive).toBe(true)
      expect(wallet.frozenReason).toBeUndefined()
    })
  })

  describe('balance invariants', () => {
    it('should maintain balance consistency', () => {
      const wallet = Wallet.create({
        userId: validUserId,
        initialBalanceKobo: 10000,
      }).value

      wallet.reserveCredits(3000, 'Reservation', 'verification', 'ver_123')
      wallet.debitWallet(2000, 'Fee', TransactionType.debit().value, 'txn_123')

      // Available: 10000 - 3000 (reserved) - 2000 (debited) = 5000
      // Reserved: 3000
      // Total: 5000 + 3000 = 8000
      expect(wallet.availableBalance.kobo).toBe(5000)
      expect(wallet.reservedBalance.kobo).toBe(3000)
      expect(wallet.totalBalance.kobo).toBe(8000)
    })
  })
})

