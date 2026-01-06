/**
 * API Validation Utilities
 *
 * Provides Zod-based request validation with consistent error formatting.
 * Validates request bodies, query parameters, and path parameters.
 */

import { z, ZodError, ZodSchema } from 'zod'
import { AppValidationError } from '@/application/shared/errors/application-errors'

/**
 * Validate request body against a Zod schema
 *
 * @param schema - Zod schema to validate against
 * @param body - Request body to validate
 * @returns Validated and typed data
 * @throws AppValidationError if validation fails
 *
 * @example
 * ```typescript
 * const schema = z.object({
 *   name: z.string().min(1),
 *   type: z.enum(['passport', 'statement'])
 * })
 *
 * const data = validateBody(schema, await req.json())
 * // data is typed as { name: string, type: 'passport' | 'statement' }
 * ```
 */
export function validateBody<T extends ZodSchema>(schema: T, body: unknown): z.infer<T> {
  try {
    return schema.parse(body)
  } catch (error) {
    if (error instanceof ZodError) {
      throw zodToValidationError(error)
    }
    throw new AppValidationError('Invalid request body')
  }
}

/**
 * Validate query parameters against a Zod schema
 *
 * @param schema - Zod schema to validate against
 * @param searchParams - URL search params
 * @returns Validated and typed data
 * @throws AppValidationError if validation fails
 *
 * @example
 * ```typescript
 * const schema = z.object({
 *   page: z.coerce.number().min(1).default(1),
 *   limit: z.coerce.number().min(1).max(100).default(20)
 * })
 *
 * const params = validateQuery(schema, req.nextUrl.searchParams)
 * ```
 */
export function validateQuery<T extends ZodSchema>(
  schema: T,
  searchParams: URLSearchParams
): z.infer<T> {
  const params = Object.fromEntries(searchParams.entries())

  try {
    return schema.parse(params)
  } catch (error) {
    if (error instanceof ZodError) {
      throw zodToValidationError(error)
    }
    throw new AppValidationError('Invalid query parameters')
  }
}

/**
 * Validate path parameters
 *
 * @param schema - Zod schema to validate against
 * @param params - Route params object
 * @returns Validated and typed data
 * @throws AppValidationError if validation fails
 */
export function validateParams<T extends ZodSchema>(
  schema: T,
  params: Record<string, string | string[] | undefined>
): z.infer<T> {
  try {
    return schema.parse(params)
  } catch (error) {
    if (error instanceof ZodError) {
      throw zodToValidationError(error)
    }
    throw new AppValidationError('Invalid path parameters')
  }
}

/**
 * Convert Zod error to AppValidationError with detailed field errors
 */
function zodToValidationError(error: ZodError): AppValidationError {
  const details: Record<string, string[]> = {}

  for (const issue of error.issues) {
    const path = issue.path.join('.') || 'root'
    if (!details[path]) {
      details[path] = []
    }
    details[path].push(issue.message)
  }

  return AppValidationError.fromDetails(details)
}

// ============================================================================
// Common Validation Schemas
// ============================================================================

/**
 * Common pagination query parameters
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

/**
 * Common sorting query parameters
 */
export const sortingSchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * UUID validation
 */
export const uuidSchema = z.string().uuid('Invalid ID format')

/**
 * Email validation
 */
export const emailSchema = z.string().email('Invalid email format').toLowerCase()

/**
 * Date range query parameters
 */
export const dateRangeSchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
})

// ============================================================================
// Document Schemas
// ============================================================================

export const documentTypeSchema = z.enum([
  'bank_statement',
  'proof_of_funds',
  'sponsorship_letter',
  'identity_document',
  'tax_return',
  'employment_letter',
  'scholarship_letter',
  'loan_approval',
  'property_valuation',
  'investment_portfolio',
  'other',
])

export const uploadDocumentSchema = z.object({
  type: documentTypeSchema,
  fileUrl: z.string().url('Invalid file URL'),
  fileName: z.string().min(1, 'File name is required'),
  fileSize: z.number().int().positive('File size must be positive'),
  mimeType: z.string().min(1, 'MIME type is required'),
  fileHash: z.string().min(1, 'File hash is required').optional(),
})

export const updateDocumentMetadataSchema = z.object({
  description: z.string().max(500).optional(),
  tags: z.array(z.string()).max(10).optional(),
})

// ============================================================================
// Verification Schemas
// ============================================================================

export const verificationTierSchema = z.enum(['ai_only', 'bank_confirmed', 'full'])

export const startVerificationSchema = z.object({
  documentId: uuidSchema,
  tier: verificationTierSchema.default('ai_only'),
})

export const recordVerificationResultSchema = z.object({
  stepType: z.enum([
    'ai_analysis',
    'bank_statement_fetch',
    'bank_balance_check',
    'bank_transaction_analysis',
    'bvn_verification',
    'nin_verification',
    'identity_matching',
    'fraud_check',
  ]),
  passed: z.boolean(),
  confidence: z.number().min(0).max(100).optional(),
  details: z.record(z.string(), z.unknown()).optional(),
})

// ============================================================================
// User Schemas
// ============================================================================

export const userRoleSchema = z.enum(['student', 'sponsor', 'university', 'admin'])

export const updateProfileSchema = z
  .object({
    firstName: z.string().min(1).max(100).optional(),
    lastName: z.string().min(1).max(100).optional(),
    phone: z.string().max(20).optional().nullable(),
    timezone: z.string().max(50).optional(),
    language: z.string().length(2).optional(),
    address: z
      .object({
        street: z.string().max(200).optional(),
        city: z.string().max(100).optional(),
        state: z.string().max(100).optional(),
        country: z.string().max(100).optional(),
        postalCode: z.string().max(20).optional(),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  })

export const updateSettingsSchema = z
  .object({
    emailNotifications: z.boolean().optional(),
    smsNotifications: z.boolean().optional(),
    twoFactorEnabled: z.boolean().optional(),
    marketingEmails: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one setting must be provided',
  })

export const onboardingStepSchema = z.object({
  step: z.enum([
    'verify_email',
    'verify_phone',
    'verify_identity',
    'complete_profile',
    'student_data',
    'sponsor_data',
    'university_data',
  ]),
  data: z.record(z.string(), z.unknown()).optional(),
})

export const changeRoleSchema = z.object({
  role: userRoleSchema,
  reason: z.string().max(500).optional(),
})

export const listUsersQuerySchema = paginationSchema.extend({
  role: userRoleSchema.optional(),
  status: z.enum(['pending', 'onboarding', 'active', 'suspended', 'deactivated', 'deleted']).optional(),
  search: z.string().max(100).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'email', 'lastName']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// ============================================================================
// Sponsorship Schemas
// ============================================================================

export const sponsorRelationshipSchema = z.enum([
  'parent',
  'grandparent',
  'sibling',
  'uncle_aunt',
  'cousin',
  'spouse',
  'employer',
  'scholarship',
  'government',
  'organization',
  'friend',
  'self',
  'other',
])

// Matches domain CommitmentPeriod: COMMITMENT_PERIODS
export const commitmentPeriodSchema = z.enum([
  'one_time',
  'per_semester',
  'per_year',
  'per_month',
  'total',
])

export const currencySchema = z.enum(['NGN', 'USD', 'GBP', 'EUR'])

export const createSponsorshipSchema = z.object({
  studentId: uuidSchema,
  relationship: sponsorRelationshipSchema,
  commitment: z.object({
    amountCents: z.number().int().positive('Amount must be positive'),
    currency: currencySchema.default('NGN'),
    period: commitmentPeriodSchema,
  }).optional(),
  notes: z.string().max(1000).optional(),
})

export const terminateSponsorshipSchema = z.object({
  reason: z.string().min(1).max(500),
})

export const rejectSponsorshipSchema = z.object({
  reason: z.string().max(500).optional(),
})

// Invitation Schemas
// Note: Invitations don't include commitment - that's set on the sponsorship when created
export const sendInvitationSchema = z.object({
  sponsorEmail: emailSchema,
  sponsorName: z.string().min(2).max(100),
  relationship: sponsorRelationshipSchema,
  message: z.string().max(1000).optional(),
  expiresInDays: z.number().int().min(1).max(90).default(14),
})

// Attestation Schemas
export const createAttestationSchema = z.object({
  documentId: uuidSchema,
  expiresInDays: z.number().int().min(1).max(30).default(7),
})

export const rejectAttestationSchema = z.object({
  reason: z.string().min(1).max(500),
})

// Query Schemas
export const listSponsorshipsQuerySchema = paginationSchema.extend({
  role: z.enum(['student', 'sponsor']).optional(),
  status: z.enum(['pending', 'accepted', 'declined', 'revoked', 'expired']).optional(),
  relationship: sponsorRelationshipSchema.optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

export const listInvitationsQuerySchema = paginationSchema.extend({
  status: z.enum(['pending', 'accepted', 'declined', 'expired']).optional(),
  sortBy: z.enum(['createdAt', 'expiresAt', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

export const listAttestationsQuerySchema = paginationSchema.extend({
  status: z.enum(['pending', 'signed', 'approved', 'flagged', 'rejected', 'expired']).optional(),
  sortBy: z.enum(['createdAt', 'signedAt', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// ============================================================================
// University Schemas
// ============================================================================

export const intakeSeasonSchema = z.enum(['spring', 'summer', 'fall', 'winter'])

export const programTypeSchema = z.enum([
  'undergraduate',
  'masters',
  'phd',
  'diploma',
  'certificate',
  'professional',
])

export const applicationStatusSchema = z.enum([
  'draft',
  'submitted',
  'under_review',
  'documents_requested',
  'approved',
  'rejected',
  'waitlisted',
  'withdrawn',
])

export const enrollmentStatusSchema = z.enum([
  'pending',
  'confirmed',
  'active',
  'deferred',
  'cancelled',
  'completed',
  'suspended',
])

// Create Application Schema
export const createApplicationSchema = z.object({
  universityId: uuidSchema,
  programId: uuidSchema,
  intakeSeason: intakeSeasonSchema,
  intakeYear: z.number().int().min(new Date().getFullYear() - 1).max(new Date().getFullYear() + 5),
})

// Withdraw Application Schema
export const withdrawApplicationSchema = z.object({
  reason: z.string().max(500).optional(),
})

// List Applications Query Schema
export const listApplicationsQuerySchema = paginationSchema.extend({
  status: applicationStatusSchema.optional(),
  intake: z.string().optional(), // e.g., "fall-2025"
  sortBy: z.enum(['createdAt', 'submittedAt', 'status', 'intake']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// List Programs Query Schema
export const listProgramsQuerySchema = paginationSchema.extend({
  universityId: uuidSchema.optional(),
  type: programTypeSchema.optional(),
  department: z.string().max(100).optional(),
  isActive: z.coerce.boolean().optional(),
  hasIntake: z.string().optional(), // e.g., "fall-2025"
  search: z.string().max(100).optional(),
  sortBy: z.enum(['name', 'code', 'department', 'createdAt', 'tuition']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
})

// List Enrollments Query Schema
export const listEnrollmentsQuerySchema = paginationSchema.extend({
  status: enrollmentStatusSchema.optional(),
  isActive: z.coerce.boolean().optional(),
  sortBy: z.enum(['createdAt', 'activatedAt', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// Funding Period Schema
export const fundingPeriodSchema = z.enum(['per_year', 'per_semester', 'total'])

// Create Program Schema
export const createProgramSchema = z.object({
  universityId: uuidSchema,
  name: z.string().min(3).max(200),
  code: z.string().min(2).max(20),
  type: programTypeSchema,
  department: z.string().min(2).max(100),
  description: z.string().max(2000).optional(),
  funding: z.object({
    tuitionCentsUSD: z.number().int().min(0),
    livingExpensesCentsUSD: z.number().int().min(0),
    healthInsuranceCentsUSD: z.number().int().min(0).optional(),
    booksCentsUSD: z.number().int().min(0).optional(),
    transportationCentsUSD: z.number().int().min(0).optional(),
    otherCentsUSD: z.number().int().min(0).optional(),
    period: fundingPeriodSchema,
    programDurationMonths: z.number().int().min(1).max(120),
  }),
  intakes: z.array(z.object({
    season: intakeSeasonSchema,
    year: z.number().int().min(new Date().getFullYear()).max(new Date().getFullYear() + 5),
  })).min(1),
  applicationDeadlines: z.record(z.string(), z.coerce.date()).optional(),
})

// Approve Application Schema
export const approveApplicationSchema = z.object({
  conditions: z.string().max(2000).optional(),
  enrollmentDeadlineDays: z.number().int().min(7).max(180).default(30),
})

// Reject Application Schema
export const rejectApplicationSchema = z.object({
  reason: z.string().min(10).max(2000),
})

// Create Enrollment Schema
export const createEnrollmentSchema = z.object({
  applicationId: uuidSchema,
  expectedGraduationDate: z.coerce.date().optional(),
})

// Activate Enrollment Schema
export const activateEnrollmentSchema = z.object({
  matricNumber: z.string().min(5).max(50).optional(),
  startDate: z.coerce.date().optional(),
})

// ============================================================================
// Payment Schemas
// ============================================================================

/**
 * Transaction type values
 */
export const transactionTypeSchema = z.enum([
  'credit',
  'debit',
  'reserve',
  'release',
])

/**
 * Transaction status values
 */
export const transactionStatusSchema = z.enum([
  'pending',
  'completed',
  'failed',
  'cancelled',
  'refunded',
])

/**
 * Subscription plan types
 */
export const subscriptionPlanTypeSchema = z.enum([
  'basic',
  'pro',
  'enterprise',
])

/**
 * Billing cycle types
 */
export const billingCycleSchema = z.enum(['monthly', 'quarterly', 'yearly'])

/**
 * Initialize wallet funding (Paystack payment)
 */
export const initializeWalletFundingSchema = z.object({
  amountKobo: z.number().int().min(100000, 'Minimum amount is NGN 1,000 (100000 kobo)').max(100000000, 'Maximum amount is NGN 1,000,000'),
  callbackUrl: z.string().url().optional(),
})

/**
 * Reserve credits for an operation
 */
export const reserveCreditsSchema = z.object({
  amountKobo: z.number().int().positive('Amount must be positive'),
  reason: z.string().min(1).max(200),
  operationType: z.enum([
    'verification',
    'document_analysis',
    'certificate_generation',
    'bank_verification',
    'sponsor_attestation',
    'other',
  ]),
  referenceId: z.string().uuid().optional(),
  expiresInMinutes: z.number().int().min(1).max(60).default(15),
})

/**
 * Complete a credit reservation
 */
export const completeReservationSchema = z.object({
  reservationId: z.string().uuid(),
  transactionId: z.string().uuid().optional(),
})

/**
 * Cancel a credit reservation
 */
export const cancelReservationSchema = z.object({
  reservationId: z.string().uuid(),
  reason: z.string().min(1).max(500).optional(),
})

/**
 * Debit credits from wallet
 */
export const debitCreditsSchema = z.object({
  amountKobo: z.number().int().positive('Amount must be positive'),
  reason: z.string().min(1).max(200),
  referenceId: z.string().uuid().optional(),
})

/**
 * Create subscription
 */
export const createSubscriptionSchema = z.object({
  planType: subscriptionPlanTypeSchema,
  billingCycle: billingCycleSchema,
  autoRenew: z.boolean().default(true),
})

/**
 * Cancel subscription
 */
export const cancelSubscriptionSchema = z.object({
  reason: z.string().min(1).max(500).optional(),
  cancelImmediately: z.boolean().default(false),
})

/**
 * Pause subscription
 */
export const pauseSubscriptionSchema = z.object({
  reason: z.string().min(1).max(500).optional(),
  resumeDate: z.coerce.date().optional(),
})

/**
 * List transactions query
 */
export const listTransactionsQuerySchema = paginationSchema.extend({
  type: transactionTypeSchema.optional(),
  status: transactionStatusSchema.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  sortBy: z.enum(['createdAt', 'amount', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * List wallet reservations query
 */
export const listReservationsQuerySchema = paginationSchema.extend({
  status: z.enum(['active', 'completed', 'cancelled', 'expired']).optional(),
  operationType: z.enum([
    'verification',
    'document_analysis',
    'certificate_generation',
    'bank_verification',
    'sponsor_attestation',
    'other',
  ]).optional(),
})

/**
 * List subscriptions query (admin)
 */
export const listSubscriptionsQuerySchema = paginationSchema.extend({
  planType: subscriptionPlanTypeSchema.optional(),
  status: z.enum(['active', 'paused', 'cancelled', 'expired', 'past_due']).optional(),
  sortBy: z.enum(['createdAt', 'currentPeriodEnd', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

// ============================================================================
// Banking Schemas
// ============================================================================

/**
 * Bank account status values
 */
export const bankAccountStatusSchema = z.enum([
  'pending',
  'linked',
  'active',
  'disconnected',
  'failed',
  'reauth_required',
  'error',
])

/**
 * Link bank account (after Mono Connect widget)
 */
export const linkBankAccountSchema = z.object({
  monoAccountId: z.string().min(10).max(50, 'Invalid Mono account ID'),
  accountName: z.string().min(1).max(200),
  accountNumber: z.string().min(4).max(20),
  bankName: z.string().min(1).max(100),
  bankCode: z.string().regex(/^\d{3}$/, 'Bank code must be 3 digits'),
  accountType: z.string().min(1).max(50),
  currency: z.string().length(3).default('NGN'),
  balance: z.object({
    amount: z.number(),
    currency: z.string().length(3),
    availableBalance: z.number().optional(),
    ledgerBalance: z.number().optional(),
  }).optional(),
})

/**
 * Exchange Mono authorization code for account
 */
export const exchangeMonoCodeSchema = z.object({
  code: z.string().min(1, 'Authorization code is required'),
})

/**
 * Disconnect bank account
 */
export const disconnectBankAccountSchema = z.object({
  reason: z.string().max(500).optional(),
})

/**
 * Sync bank balance
 */
export const syncBankBalanceSchema = z.object({
  amount: z.number(),
  currency: z.string().length(3),
  availableBalance: z.number().optional(),
  ledgerBalance: z.number().optional(),
})

/**
 * Fetch bank statement
 */
export const fetchBankStatementSchema = z.object({
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
})

/**
 * List bank accounts query
 */
export const listBankAccountsQuerySchema = paginationSchema.extend({
  status: bankAccountStatusSchema.optional(),
  bankCode: z.string().regex(/^\d{3}$/).optional(),
  currency: z.string().length(3).optional(),
  needsReauth: z.coerce.boolean().optional(),
  sortBy: z.enum(['createdAt', 'lastSyncedAt', 'bankName', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * List bank statements query
 */
export const listBankStatementsQuerySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
})

// ============================================================================
// Settings Schemas
// ============================================================================

/**
 * Update user profile (settings version - includes avatar)
 */
export const settingsUpdateProfileSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    firstName: z.string().min(1).max(100).optional(),
    lastName: z.string().min(1).max(100).optional(),
    phone: z.string().max(20).optional().nullable(),
    avatar: z.string().url('Invalid avatar URL').optional().nullable(),
    timezone: z.string().max(50).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  })

/**
 * Notification preferences schema
 */
export const notificationPreferencesSchema = z
  .object({
    email: z.boolean().optional(),
    sms: z.boolean().optional(),
    push: z.boolean().optional(),
    inApp: z.boolean().optional(),
    // Granular notification types
    documentUpdates: z.boolean().optional(),
    verificationAlerts: z.boolean().optional(),
    sponsorshipNotifications: z.boolean().optional(),
    securityAlerts: z.boolean().optional(),
    marketingEmails: z.boolean().optional(),
    weeklyDigest: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one preference must be provided',
  })

/**
 * Privacy settings schema
 */
export const privacySettingsSchema = z
  .object({
    profileVisibility: z.enum(['public', 'private', 'connections_only']).optional(),
    showEmail: z.boolean().optional(),
    showPhone: z.boolean().optional(),
    allowSearchEngineIndexing: z.boolean().optional(),
    shareActivityWithSponsors: z.boolean().optional(),
    shareDataWithUniversities: z.boolean().optional(),
    twoFactorEnabled: z.boolean().optional(),
    sessionTimeout: z.number().int().min(5).max(1440).optional(), // minutes (5 min to 24 hours)
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one setting must be provided',
  })

/**
 * Appearance settings schema
 */
export const appearanceSettingsSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'system']).optional(),
    language: z.string().min(2).max(10).optional(), // e.g., 'en', 'en-US', 'fr'
    dateFormat: z.enum(['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD']).optional(),
    timeFormat: z.enum(['12h', '24h']).optional(),
    fontSize: z.enum(['small', 'medium', 'large']).optional(),
    compactMode: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one setting must be provided',
  })

/**
 * Complete onboarding step schema
 */
export const completeOnboardingStepSchema = z.object({
  stepId: z.string().min(1).max(100),
  data: z.record(z.string(), z.unknown()).optional(),
})

/**
 * Skip onboarding schema
 */
export const skipOnboardingSchema = z.object({
  reason: z.string().max(500).optional(),
  remindAfterDays: z.number().int().min(1).max(90).default(7),
})

/**
 * Request data export schema
 */
export const requestDataExportSchema = z.object({
  format: z.enum(['json', 'csv', 'pdf']).default('json'),
  includeDocuments: z.boolean().default(true),
  includeTransactions: z.boolean().default(true),
  includeVerifications: z.boolean().default(true),
})

/**
 * Request account deletion schema
 */
export const requestAccountDeletionSchema = z.object({
  password: z.string().min(1, 'Password is required'),
  confirmationText: z.literal('DELETE MY ACCOUNT', {
    message: 'Please type "DELETE MY ACCOUNT" to confirm',
  }),
  reason: z.string().max(1000).optional(),
  feedback: z.string().max(2000).optional(),
})

// ============================================================================
// Auth Schemas
// ============================================================================

/**
 * Password validation schema with strength requirements
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/\d/, 'Password must contain at least one number')

/**
 * Login request schema
 */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().default(false),
  deviceFingerprint: z.string().optional(),
})

/**
 * Register request schema
 */
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm password is required'),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  role: z.enum(['student', 'sponsor', 'university']).default('student'),
  acceptedTerms: z.boolean().refine((val) => val === true, {
    message: 'You must accept the terms and conditions',
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

/**
 * Magic link request schema
 */
export const magicLinkRequestSchema = z.object({
  email: emailSchema,
})

/**
 * Magic link verify schema
 */
export const magicLinkVerifySchema = z.object({
  token: z.string().min(1, 'Token is required'),
  type: z.enum(['magiclink', 'recovery', 'signup', 'invite']).default('magiclink'),
})

/**
 * Password forgot request schema
 */
export const passwordForgotSchema = z.object({
  email: emailSchema,
})

/**
 * Password reset schema
 */
export const passwordResetSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm password is required'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

/**
 * Password change schema (authenticated users)
 */
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, 'Confirm password is required'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
}).refine((data) => data.currentPassword !== data.newPassword, {
  message: 'New password must be different from current password',
  path: ['newPassword'],
})

/**
 * TOTP setup schema (requires password verification)
 */
export const totpSetupSchema = z.object({
  password: z.string().min(1, 'Password is required for security verification'),
})

/**
 * TOTP verify schema
 */
export const totpVerifySchema = z.object({
  code: z.string().length(6, 'TOTP code must be 6 digits').regex(/^\d+$/, 'TOTP code must contain only numbers'),
})

/**
 * TOTP disable schema (requires password verification)
 */
export const totpDisableSchema = z.object({
  password: z.string().min(1, 'Password is required for security verification'),
  code: z.string().length(6, 'TOTP code must be 6 digits').regex(/^\d+$/, 'TOTP code must contain only numbers'),
})

/**
 * Revoke session schema
 */
export const revokeSessionSchema = z.object({
  sessionId: uuidSchema,
})

/**
 * Google OAuth state schema
 */
export const googleOAuthStateSchema = z.object({
  redirectTo: z.string().url().optional(),
})

/**
 * Google OAuth callback schema
 */
export const googleOAuthCallbackSchema = z.object({
  code: z.string().min(1, 'Authorization code is required'),
  state: z.string().optional(),
})

/**
 * Payment initialization schema
 */
export const initializePaymentSchema = z.object({
  amountKobo: z.number().int().positive('Amount must be positive'),
  email: z.string().email('Invalid email address'),
  description: z.string().min(1, 'Description is required').max(500, 'Description too long'),
  callbackUrl: z.string().url('Invalid callback URL').optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  paymentMethod: z.enum(['card', 'bank_transfer', 'ussd', 'qr', 'mobile_money', 'bank']).optional(),
})

/**
 * Payment refund schema
 */
export const refundPaymentSchema = z.object({
  reason: z.string().min(1, 'Refund reason is required').max(500, 'Reason too long'),
  amountKobo: z.number().int().positive('Amount must be positive').optional(),
  refundedBy: z.string().uuid('Invalid user ID').optional(),
})

/**
 * Payment status enum
 */
export const paymentStatusSchema = z.enum(['pending', 'success', 'failed', 'refunded', 'expired'])

/**
 * BVN verification schema
 */
export const verifyBVNSchema = z.object({
  bvn: z.string().length(11, 'BVN must be 11 digits').regex(/^\d+$/, 'BVN must contain only numbers'),
  providedName: z.string().min(1, 'Name is required').max(200, 'Name too long'),
})

/**
 * NIN verification schema
 */
export const verifyNINSchema = z.object({
  nin: z.string().length(11, 'NIN must be 11 digits').regex(/^\d+$/, 'NIN must contain only numbers'),
  providedName: z.string().min(1, 'Name is required').max(200, 'Name too long'),
})

/**
 * Liveness check schema
 */
export const livenessCheckSchema = z.object({
  selfieBase64: z.string().min(1, 'Selfie image is required'),
})

/**
 * Face match schema
 */
export const faceMatchSchema = z.object({
  selfieBase64: z.string().min(1, 'Selfie image is required'),
  bvn: z.string().length(11, 'BVN must be 11 digits').regex(/^\d+$/, 'BVN must contain only numbers').optional(),
  nin: z.string().length(11, 'NIN must be 11 digits').regex(/^\d+$/, 'NIN must contain only numbers').optional(),
}).refine((data) => data.bvn || data.nin, {
  message: 'Either BVN or NIN must be provided',
})
