/**
 * Credit Package Repository Interface
 *
 * Defines the contract for persisting and retrieving CreditPackage aggregates.
 * Implementation lives in Infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { CreditPackage } from '../aggregates/credit-package'
import { CreditPackageId } from '../value-objects/credit-package-id'
import { type CreditPackageRepositoryError } from '../errors/payment-repository-errors'

export interface ICreditPackageRepository {
  /**
   * Find credit package by ID
   */
  findById(id: CreditPackageId): Promise<Result<CreditPackage | null, CreditPackageRepositoryError>>

  /**
   * Find all active credit packages
   */
  findAllActive(): Promise<Result<CreditPackage[], CreditPackageRepositoryError>>

  /**
   * Find all credit packages (active and inactive)
   */
  findAll(): Promise<Result<CreditPackage[], CreditPackageRepositoryError>>

  /**
   * Save a new credit package
   */
  save(creditPackage: CreditPackage): Promise<Result<void, CreditPackageRepositoryError>>

  /**
   * Update an existing credit package
   */
  update(creditPackage: CreditPackage): Promise<Result<void, CreditPackageRepositoryError>>

  /**
   * Delete a credit package (soft delete)
   */
  delete(id: CreditPackageId): Promise<Result<void, CreditPackageRepositoryError>>
}

