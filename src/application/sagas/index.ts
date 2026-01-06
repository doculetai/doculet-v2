/**
 * Saga Pattern Implementation
 *
 * The Saga pattern manages distributed transactions that span multiple
 * bounded contexts. Each saga defines a sequence of steps with corresponding
 * compensation actions that are executed on failure to maintain consistency.
 *
 * Key Components:
 * - Saga: Base class for defining saga workflows
 * - SagaStep: Individual step in a saga with execute/compensate methods
 * - SagaOrchestrator: Manages saga lifecycle and execution
 *
 * Available Sagas:
 * - UserOnboardingSaga: Orchestrates user registration and setup
 * - PaymentProcessingSaga: Handles payment workflow with compensation
 * - DocumentVerificationSaga: Manages document verification process
 *
 * @example
 * ```typescript
 * import {
 *   getSagaOrchestrator,
 *   createUserOnboardingSaga
 * } from '@/application/sagas'
 *
 * // Get orchestrator
 * const orchestrator = getSagaOrchestrator()
 *
 * // Create and execute saga
 * const saga = createUserOnboardingSaga(
 *   { userId, email, role: 'student' },
 *   { userRepository, notificationRepository, ... }
 * )
 *
 * const result = await orchestrator.execute(saga)
 *
 * if (Result.isOk(result)) {
 *   console.log('Onboarding complete:', result.value.executedSteps)
 * } else {
 *   console.error('Onboarding failed:', result.error.message)
 *   console.log('Compensated steps:', result.value?.compensatedSteps)
 * }
 * ```
 */

// ============================================================================
// Saga Infrastructure
// ============================================================================

// Base classes and types
export {
  Saga,
  type SagaStatus,
  type SagaExecutionResult,
  type SagaOptions,
  type SagaLogEntry,
} from './saga-base'

// Step types and helpers
export {
  type SagaStep,
  type SagaExecutionContext,
  SagaStepBuilder,
  createStep,
  sagaStep,
  noOpCompensation,
} from './saga-step'

// Error types
export {
  SagaError,
  SagaErrorCodes,
  type SagaErrorCode,
  SagaStepError,
  SagaCompensationError,
  SagaTimeoutError,
  InvalidSagaStateError,
  sagaFail,
} from './saga-errors'

// Orchestrator
export {
  SagaOrchestrator,
  type SagaRecord,
  type SagaOrchestratorConfig,
  type SagaStartedEvent,
  type SagaCompletedEvent,
  type SagaFailedEvent,
  type SagaCompensatedEvent,
  getSagaOrchestrator,
  createSagaOrchestrator,
  resetSagaOrchestrator,
} from './saga-orchestrator'

// ============================================================================
// Concrete Sagas
// ============================================================================

// User Onboarding Saga
export {
  UserOnboardingSaga,
  createUserOnboardingSaga,
  type OnboardingSagaState,
  type OnboardingSagaInput,
  type OnboardingSagaDependencies,
} from './user-onboarding-saga'

// Payment Processing Saga
export {
  PaymentProcessingSaga,
  createPaymentProcessingSaga,
  type PaymentType,
  type PaymentSagaState,
  type PaymentSagaInput,
  type PaymentSagaDependencies,
} from './payment-processing-saga'

// Document Verification Saga
export {
  DocumentVerificationSaga,
  createDocumentVerificationSaga,
  type FraudSignal,
  type VerificationSagaState,
  type VerificationSagaInput,
  type VerificationSagaDependencies,
} from './document-verification-saga'
