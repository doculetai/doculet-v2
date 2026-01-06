/**
 * Unit of Work and Outbox Pattern Usage Examples
 *
 * This file demonstrates how to use the Unit of Work pattern
 * with the Outbox Pattern for guaranteed event delivery.
 *
 * NOTE: This is example code, not meant to be executed directly.
 */

import { createClient } from '@/lib/supabase/server'
import { createUnitOfWorkWithDispatcher } from '@/infrastructure/persistence/unit-of-work-factory'
import { DocumentSupabaseRepository } from '@/infrastructure/persistence/supabase/document-repository'
import { UserSupabaseRepository } from '@/infrastructure/persistence/supabase/user-repository'
import { WalletSupabaseRepository } from '@/infrastructure/persistence/supabase/wallet-repository'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { UserId } from '@/domain/user/value-objects'

// ============================================================================
// Example 1: Single Aggregate with Outbox
// ============================================================================

/**
 * Example: Save a document with guaranteed event delivery
 */
export async function exampleSaveDocumentWithOutbox(
  documentIdValue: string,
  verificationId: string,
  trustScore: number
) {
  const supabase = await createClient()
  const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)

  // Create properly typed IDs
  const documentId = DocumentId.fromTrusted(documentIdValue)

  await unitOfWork.begin()

  try {
    const repository = new DocumentSupabaseRepository(supabase, eventDispatcher)

    // Load and modify document - findById returns Result<Document, Error>
    const documentResult = await repository.findById(documentId)
    if (!Result.isOk(documentResult)) {
      throw new Error('Document not found')
    }

    // Unwrap the Result to get the actual Document entity
    const document = documentResult.value

    // markVerified takes (verificationId, trustScore, certificateId?)
    document.markVerified(verificationId, trustScore)

    // Save - events are automatically added to outbox
    await repository.update(document)

    // Commit - events are persisted to outbox in same transaction
    const commitResult = await unitOfWork.commit()
    if (!Result.isOk(commitResult)) {
      throw commitResult.error
    }

    // Events will be processed by outbox processor
  } catch (error) {
    await unitOfWork.rollback()
    throw error
  }
}

// ============================================================================
// Example 2: Multi-Aggregate Transaction
// ============================================================================

/**
 * Example: Update user and document in a single transaction
 */
export async function exampleMultiAggregateTransaction(
  userIdValue: string,
  documentIdValue: string,
  verificationId: string,
  trustScore: number
) {
  const supabase = await createClient()
  const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)

  // Create properly typed IDs
  const userId = UserId.fromTrusted(userIdValue)
  const documentId = DocumentId.fromTrusted(documentIdValue)

  await unitOfWork.begin()

  try {
    const userRepository = new UserSupabaseRepository(supabase, eventDispatcher)
    const documentRepository = new DocumentSupabaseRepository(supabase, eventDispatcher)

    // Load aggregates - both return Result types
    const userResult = await userRepository.findById(userId)
    const documentResult = await documentRepository.findById(documentId)

    // Check Results before unwrapping
    if (!Result.isOk(userResult) || !Result.isOk(documentResult)) {
      throw new Error('User or document not found')
    }

    // Unwrap the Results to get actual entities
    const user = userResult.value
    const document = documentResult.value

    // Modify both aggregates using their actual methods
    // User: mark identity as verified (example onboarding step)
    user.markIdentityVerified()
    // Document: mark as verified with verification ID and trust score
    document.markVerified(verificationId, trustScore)

    // Save both - events collected but not dispatched yet
    await userRepository.update(user)
    await documentRepository.update(document)

    // Commit - all changes and events in single transaction
    const commitResult = await unitOfWork.commit()
    if (!Result.isOk(commitResult)) {
      throw commitResult.error
    }

    // All events are in outbox and will be processed
  } catch (error) {
    await unitOfWork.rollback()
    throw error
  }
}

// ============================================================================
// Example 3: Using in Command Handler
// ============================================================================

/**
 * Example: Command handler using Unit of Work
 */
export async function exampleCommandHandlerWithUoW(
  userIdValue: string,
  fundingAmountKobo: number,
  fundingSource: string,
  transactionId: string
) {
  const supabase = await createClient()
  const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)

  // Create properly typed ID
  const userId = UserId.fromTrusted(userIdValue)

  await unitOfWork.begin()

  try {
    // Create repositories with UoW-aware event dispatcher
    const userRepository = new UserSupabaseRepository(supabase, eventDispatcher)
    const walletRepository = new WalletSupabaseRepository(supabase, eventDispatcher)

    // Load user and wallet - both return Result types
    const userResult = await userRepository.findById(userId)
    const walletResult = await walletRepository.findByUserId(userIdValue)

    // Check Results before unwrapping
    if (!Result.isOk(userResult) || !Result.isOk(walletResult)) {
      throw new Error('User or wallet not found')
    }

    // Unwrap the Results
    const user = userResult.value
    const wallet = walletResult.value

    // Perform business operations using actual entity methods
    // User: record login event (example of user action)
    user.recordLogin()
    // Wallet: fund wallet with credits (using fundWallet method)
    wallet.fundWallet(fundingAmountKobo, fundingSource, transactionId)

    // Save - events collected
    await userRepository.update(user)
    await walletRepository.update(wallet)

    // Commit - atomic operation
    await unitOfWork.commit()
  } catch (error) {
    await unitOfWork.rollback()
    throw error
  }
}

// ============================================================================
// Example 4: Error Handling and Rollback
// ============================================================================

/**
 * Example: Proper error handling with rollback
 */
export async function exampleErrorHandling(
  documentId1Value: string,
  documentId2Value: string,
  verificationId: string,
  trustScore: number
) {
  const supabase = await createClient()
  const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)

  // Create properly typed IDs
  const documentId1 = DocumentId.fromTrusted(documentId1Value)
  const documentId2 = DocumentId.fromTrusted(documentId2Value)

  await unitOfWork.begin()

  try {
    const repository = new DocumentSupabaseRepository(supabase, eventDispatcher)

    // First operation succeeds - unwrap Result properly
    const document1Result = await repository.findById(documentId1)
    if (!Result.isOk(document1Result)) {
      throw new Error('First document not found')
    }
    const document1 = document1Result.value
    document1.markVerified(verificationId, trustScore)
    await repository.update(document1)

    // Second operation fails
    const document2Result = await repository.findById(documentId2)
    if (!Result.isOk(document2Result)) {
      throw new Error('Second document not found') // This will trigger rollback
    }

    const document2 = document2Result.value
    document2.markVerified(verificationId, trustScore)
    await repository.update(document2)

    // This won't be reached if error occurs
    await unitOfWork.commit()
  } catch (error) {
    // Rollback ensures no partial changes
    await unitOfWork.rollback()

    // Re-throw or handle error appropriately
    throw error
  }
}

// ============================================================================
// Example 5: Without Unit of Work (Immediate Dispatch)
// ============================================================================

/**
 * Example: Normal operation without Unit of Work
 * Events are dispatched immediately (no outbox)
 */
export async function exampleWithoutUoW(
  documentIdValue: string,
  verificationId: string,
  trustScore: number
) {
  // Import the repository event dispatcher for immediate dispatch
  const { repositoryEventDispatcher } = await import('@/infrastructure/events')

  const supabase = await createClient()
  const repository = new DocumentSupabaseRepository(
    supabase,
    repositoryEventDispatcher // Uses immediate dispatch
  )

  // Create properly typed ID
  const documentId = DocumentId.fromTrusted(documentIdValue)

  // Load document - returns Result type
  const documentResult = await repository.findById(documentId)
  if (!Result.isOk(documentResult)) {
    throw new Error('Document not found')
  }

  // Unwrap Result to get actual entity
  const document = documentResult.value

  // markVerified takes (verificationId, trustScore, certificateId?)
  document.markVerified(verificationId, trustScore)

  // Events are dispatched immediately after save
  await repository.update(document)
}
