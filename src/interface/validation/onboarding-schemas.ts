/**
 * Onboarding Form Validation Schemas
 * Zod schemas for KYC verification and onboarding steps
 * Designed for react-hook-form with zodResolver - validate on blur + submit
 */

import { z } from 'zod'

// ============================================================================
// Nigerian ID Validators
// ============================================================================

/**
 * BVN (Bank Verification Number) - 11 digits
 * Format: XXXXXXXXXXX (all digits)
 */
const bvnSchema = z
  .string()
  .length(11, 'BVN must be exactly 11 digits')
  .regex(/^\d{11}$/, 'BVN must contain only digits')
  .describe('Bank Verification Number')

/**
 * NIN (National Identification Number) - 11 digits
 * Format: XXXXXXXXXXX (all digits)
 */
const ninSchema = z
  .string()
  .length(11, 'NIN must be exactly 11 digits')
  .regex(/^\d{11}$/, 'NIN must contain only digits')
  .describe('National Identification Number')

// ============================================================================
// Date of Birth Schema
// Must be at least 18 years old
// ============================================================================

const dateOfBirthSchema = z
  .string()
  .min(1, 'Date of birth is required')
  .refine(
    (val) => {
      const date = new Date(val)
      return !isNaN(date.getTime())
    },
    { message: 'Please enter a valid date' }
  )
  .refine(
    (val) => {
      const date = new Date(val)
      const today = new Date()
      const age = today.getFullYear() - date.getFullYear()
      const monthDiff = today.getMonth() - date.getMonth()
      const dayDiff = today.getDate() - date.getDate()

      // Check if 18 or older
      if (age > 18) return true
      if (age === 18 && monthDiff > 0) return true
      if (age === 18 && monthDiff === 0 && dayDiff >= 0) return true
      return false
    },
    { message: 'You must be at least 18 years old' }
  )
  .refine(
    (val) => {
      const date = new Date(val)
      const minDate = new Date()
      minDate.setFullYear(minDate.getFullYear() - 120)
      return date >= minDate
    },
    { message: 'Please enter a valid date of birth' }
  )

// ============================================================================
// BVN Verification Schema
// ============================================================================

export const bvnVerificationSchema = z.object({
  bvn: bvnSchema,
  dateOfBirth: dateOfBirthSchema,
  firstName: z
    .string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must be less than 50 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
  lastName: z
    .string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must be less than 50 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens, and apostrophes'),
  consent: z.boolean().refine((val) => val === true, {
    message: 'You must consent to BVN verification',
  }),
})

export type BVNVerificationFormData = z.infer<typeof bvnVerificationSchema>

// ============================================================================
// NIN Verification Schema
// ============================================================================

export const ninVerificationSchema = z.object({
  nin: ninSchema,
  dateOfBirth: dateOfBirthSchema,
  consent: z.boolean().refine((val) => val === true, {
    message: 'You must consent to NIN verification',
  }),
})

export type NINVerificationFormData = z.infer<typeof ninVerificationSchema>

// ============================================================================
// Profile Step Schema (Onboarding)
// ============================================================================

export const profileStepSchema = z.object({
  firstName: z
    .string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must be less than 50 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'First name can only contain letters'),
  lastName: z
    .string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must be less than 50 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Last name can only contain letters'),
  phone: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(val),
      { message: 'Please enter a valid phone number' }
    ),
  dateOfBirth: dateOfBirthSchema.optional(),
})

export type ProfileStepFormData = z.infer<typeof profileStepSchema>

// ============================================================================
// Company Info Schema (Sponsor Onboarding)
// ============================================================================

export const companyInfoSchema = z.object({
  companyName: z
    .string()
    .min(2, 'Company name must be at least 2 characters')
    .max(200, 'Company name must be less than 200 characters'),
  registrationNumber: z
    .string()
    .min(5, 'Registration number must be at least 5 characters')
    .max(50, 'Registration number must be less than 50 characters')
    .regex(/^[A-Za-z0-9\-\/]+$/, 'Registration number can only contain letters, numbers, hyphens, and slashes'),
  taxId: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[A-Za-z0-9\-]+$/.test(val),
      { message: 'Tax ID can only contain letters, numbers, and hyphens' }
    ),
  website: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^(https?:\/\/)?(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/.test(val),
      { message: 'Please enter a valid website URL' }
    ),
  address: z.object({
    street: z
      .string()
      .min(5, 'Street address must be at least 5 characters')
      .max(200, 'Street address must be less than 200 characters'),
    city: z
      .string()
      .min(2, 'City must be at least 2 characters')
      .max(100, 'City must be less than 100 characters'),
    state: z
      .string()
      .min(2, 'State must be at least 2 characters')
      .max(100, 'State must be less than 100 characters'),
    postalCode: z
      .string()
      .optional()
      .refine(
        (val) => !val || /^[A-Za-z0-9\s\-]{3,20}$/.test(val),
        { message: 'Please enter a valid postal code' }
      ),
    country: z
      .string()
      .min(2, 'Country is required')
      .max(100, 'Country must be less than 100 characters'),
  }),
  phone: z
    .string()
    .min(1, 'Company phone number is required')
    .refine(
      (val) => /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(val),
      { message: 'Please enter a valid phone number' }
    ),
  email: z
    .string()
    .email('Please enter a valid email address')
    .optional(),
  contactPerson: z.object({
    name: z
      .string()
      .min(2, 'Contact name must be at least 2 characters')
      .max(100, 'Contact name must be less than 100 characters'),
    title: z
      .string()
      .min(2, 'Job title must be at least 2 characters')
      .max(100, 'Job title must be less than 100 characters'),
    email: z
      .string()
      .email('Please enter a valid email address'),
    phone: z
      .string()
      .optional()
      .refine(
        (val) => !val || /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(val),
        { message: 'Please enter a valid phone number' }
      ),
  }),
})

export type CompanyInfoFormData = z.infer<typeof companyInfoSchema>

// ============================================================================
// Institution Info Schema (University Onboarding)
// ============================================================================

export const institutionInfoSchema = z.object({
  institutionName: z
    .string()
    .min(3, 'Institution name must be at least 3 characters')
    .max(300, 'Institution name must be less than 300 characters'),
  institutionType: z.enum(['university', 'polytechnic', 'college', 'vocational', 'other'], {
    message: 'Please select an institution type',
  }),
  country: z
    .string()
    .min(2, 'Country is required')
    .max(100, 'Country must be less than 100 characters'),
  state: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.length >= 2,
      { message: 'State must be at least 2 characters' }
    ),
  city: z
    .string()
    .min(2, 'City must be at least 2 characters')
    .max(100, 'City must be less than 100 characters'),
  accreditationNumber: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[A-Za-z0-9\-\/]+$/.test(val),
      { message: 'Accreditation number can only contain letters, numbers, hyphens, and slashes' }
    ),
  accreditingBody: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.length >= 2,
      { message: 'Accrediting body must be at least 2 characters' }
    ),
  website: z
    .string()
    .refine(
      (val) => /^(https?:\/\/)?(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/.test(val),
      { message: 'Please enter a valid website URL' }
    ),
  adminEmail: z
    .string()
    .email('Please enter a valid email address'),
  adminPhone: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(val),
      { message: 'Please enter a valid phone number' }
    ),
})

export type InstitutionInfoFormData = z.infer<typeof institutionInfoSchema>

// ============================================================================
// Team Setup Schema (University Onboarding)
// ============================================================================

export const teamMemberSchema = z.object({
  email: z
    .string()
    .email('Please enter a valid email address'),
  role: z.enum(['admin', 'verifier', 'viewer'], {
    message: 'Please select a role',
  }),
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .optional(),
})

export const teamSetupSchema = z.object({
  members: z
    .array(teamMemberSchema)
    .max(10, 'You can invite up to 10 team members at once')
    .optional()
    .default([]),
  skipTeamSetup: z.boolean().optional().default(false),
})

export type TeamMemberFormData = z.infer<typeof teamMemberSchema>
export type TeamSetupFormData = z.infer<typeof teamSetupSchema>

// ============================================================================
// First Document Upload Schema (Student Onboarding)
// ============================================================================

export const firstDocumentSchema = z.object({
  documentType: z.enum([
    'bank_statement',
    'admission_letter',
    'passport',
    'birth_certificate',
    'academic_transcript',
    'other',
  ], {
    message: 'Please select a document type',
  }),
  file: z
    .custom<File>((v) => v instanceof File, { message: 'Please select a file' })
    .refine((file) => file.size <= 10 * 1024 * 1024, {
      message: 'File must be less than 10MB',
    })
    .refine(
      (file) => [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/webp',
      ].includes(file.type),
      { message: 'Only PDF, JPEG, PNG, and WebP files are allowed' }
    ),
  description: z
    .string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
})

export type FirstDocumentFormData = z.infer<typeof firstDocumentSchema>

// ============================================================================
// Onboarding Step Completion Schema
// ============================================================================

export const onboardingStepSchema = z.enum([
  'profile',
  'kyc_bvn',
  'kyc_nin',
  'first_document',
  'company_info',
  'institution_info',
  'team_setup',
])

export type OnboardingStep = z.infer<typeof onboardingStepSchema>

export const completeOnboardingStepSchema = z.object({
  step: onboardingStepSchema,
})

export type CompleteOnboardingStepFormData = z.infer<typeof completeOnboardingStepSchema>

// ============================================================================
// Onboarding Steps by Role
// ============================================================================

export const STUDENT_ONBOARDING_STEPS: OnboardingStep[] = [
  'profile',
  'kyc_bvn',
  'kyc_nin',
  'first_document',
]

export const SPONSOR_ONBOARDING_STEPS: OnboardingStep[] = [
  'profile',
  'company_info',
  'kyc_bvn',
]

export const UNIVERSITY_ONBOARDING_STEPS: OnboardingStep[] = [
  'profile',
  'institution_info',
  'team_setup',
]

export function getOnboardingStepsForRole(role: 'student' | 'sponsor' | 'university'): OnboardingStep[] {
  switch (role) {
    case 'student':
      return STUDENT_ONBOARDING_STEPS
    case 'sponsor':
      return SPONSOR_ONBOARDING_STEPS
    case 'university':
      return UNIVERSITY_ONBOARDING_STEPS
  }
}

// ============================================================================
// Step Labels
// ============================================================================

export const ONBOARDING_STEP_LABELS: Record<OnboardingStep, { title: string; description: string }> = {
  profile: {
    title: 'Complete Profile',
    description: 'Add your personal information',
  },
  kyc_bvn: {
    title: 'BVN Verification',
    description: 'Verify your Bank Verification Number',
  },
  kyc_nin: {
    title: 'NIN Verification',
    description: 'Verify your National ID Number',
  },
  first_document: {
    title: 'Upload Document',
    description: 'Upload your first document for verification',
  },
  company_info: {
    title: 'Company Details',
    description: 'Add your company information',
  },
  institution_info: {
    title: 'Institution Details',
    description: 'Add your institution information',
  },
  team_setup: {
    title: 'Team Setup',
    description: 'Invite team members to your organization',
  },
}

// ============================================================================
// Nigerian States (for address forms)
// ============================================================================

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
  'FCT', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi',
  'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun',
  'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
] as const

export type NigerianState = typeof NIGERIAN_STATES[number]
