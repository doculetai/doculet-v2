'use client'

/**
 * Admin React Query Hooks
 *
 * Hooks for platform administration features including:
 * - Institution management
 * - CMS content management
 * - Credit system administration
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Query Keys
// ============================================================================

export const adminKeys = {
  all: ['admin'] as const,
  // Institutions
  institutions: () => [...adminKeys.all, 'institutions'] as const,
  institutionsList: (filters?: InstitutionFilters) =>
    [...adminKeys.institutions(), 'list', filters] as const,
  institution: (id: string) => [...adminKeys.institutions(), 'detail', id] as const,
  institutionActivity: (id: string) =>
    [...adminKeys.institutions(), 'activity', id] as const,
  // Content (CMS)
  content: () => [...adminKeys.all, 'content'] as const,
  faqs: () => [...adminKeys.content(), 'faqs'] as const,
  faq: (id: string) => [...adminKeys.content(), 'faq', id] as const,
  pages: () => [...adminKeys.content(), 'pages'] as const,
  page: (slug: string) => [...adminKeys.content(), 'page', slug] as const,
  emailTemplates: () => [...adminKeys.content(), 'email-templates'] as const,
  emailTemplate: (id: string) => [...adminKeys.content(), 'email-template', id] as const,
  announcements: () => [...adminKeys.content(), 'announcements'] as const,
  // Credits
  credits: () => [...adminKeys.all, 'credits'] as const,
  creditPackages: () => [...adminKeys.credits(), 'packages'] as const,
  creditPackage: (id: string) => [...adminKeys.credits(), 'package', id] as const,
  creditTransactions: (filters?: CreditTransactionFilters) =>
    [...adminKeys.credits(), 'transactions', filters] as const,
  promoCodes: () => [...adminKeys.credits(), 'promo-codes'] as const,
  promoCode: (id: string) => [...adminKeys.credits(), 'promo-code', id] as const,
  creditStats: () => [...adminKeys.credits(), 'stats'] as const,
}

// ============================================================================
// Institution Types
// ============================================================================

export type InstitutionStatus = 'pending' | 'active' | 'suspended' | 'rejected'
export type InstitutionType = 'university' | 'college' | 'polytechnic' | 'other'

export interface Institution {
  id: string
  name: string
  shortName?: string
  type: InstitutionType
  country: string
  state?: string
  city?: string
  email: string
  phone?: string
  website?: string
  logoUrl?: string
  status: InstitutionStatus
  verificationCount: number
  documentCount: number
  studentCount: number
  joinedAt: string
  lastActiveAt?: string
  verifiedAt?: string
  suspendedAt?: string
  suspensionReason?: string
}

export interface InstitutionActivity {
  id: string
  institutionId: string
  type: 'verification' | 'document_upload' | 'student_registration' | 'login'
  description: string
  metadata?: Record<string, unknown>
  createdAt: string
}

export interface InstitutionFilters {
  search?: string
  status?: InstitutionStatus | 'all'
  country?: string
  type?: InstitutionType | 'all'
  page?: number
  limit?: number
}

export interface InstitutionListResponse {
  items: Institution[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CreateInstitutionData {
  name: string
  shortName?: string
  type: InstitutionType
  country: string
  state?: string
  city?: string
  email: string
  phone?: string
  website?: string
}

export interface UpdateInstitutionStatusData {
  institutionId: string
  status: InstitutionStatus
  reason?: string
}

// ============================================================================
// Content (CMS) Types
// ============================================================================

export interface FAQ {
  id: string
  question: string
  answer: string
  category: string
  order: number
  isPublished: boolean
  createdAt: string
  updatedAt: string
}

export interface StaticPage {
  slug: string
  title: string
  content: string
  metaDescription?: string
  isPublished: boolean
  lastEditedBy?: string
  createdAt: string
  updatedAt: string
}

export interface EmailTemplate {
  id: string
  name: string
  slug: string
  subject: string
  htmlContent: string
  textContent?: string
  variables: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Announcement {
  id: string
  title: string
  message: string
  type: 'info' | 'warning' | 'success' | 'error'
  targetRoles: ('student' | 'university' | 'sponsor' | 'admin')[]
  isActive: boolean
  startDate?: string
  endDate?: string
  createdAt: string
  updatedAt: string
}

export interface CreateFAQData {
  question: string
  answer: string
  category: string
  order?: number
  isPublished?: boolean
}

export interface UpdateFAQData extends Partial<CreateFAQData> {
  id: string
}

export interface UpdatePageData {
  slug: string
  title?: string
  content?: string
  metaDescription?: string
  isPublished?: boolean
}

export interface UpdateEmailTemplateData {
  id: string
  subject?: string
  htmlContent?: string
  textContent?: string
  isActive?: boolean
}

export interface CreateAnnouncementData {
  title: string
  message: string
  type: 'info' | 'warning' | 'success' | 'error'
  targetRoles: ('student' | 'university' | 'sponsor' | 'admin')[]
  startDate?: string
  endDate?: string
}

export interface UpdateAnnouncementData extends Partial<CreateAnnouncementData> {
  id: string
  isActive?: boolean
}

// ============================================================================
// Credit System Types
// ============================================================================

export interface CreditPackage {
  id: string
  name: string
  description?: string
  credits: number
  price: number
  currency: string
  discount?: number
  isPopular: boolean
  isActive: boolean
  validityDays?: number
  createdAt: string
  updatedAt: string
}

export interface CreditTransaction {
  id: string
  userId: string
  userName?: string
  userEmail?: string
  type: 'purchase' | 'grant' | 'refund' | 'usage' | 'expiry' | 'promo'
  amount: number
  balanceBefore: number
  balanceAfter: number
  description?: string
  reference?: string
  packageId?: string
  promoCodeId?: string
  adminId?: string
  adminName?: string
  createdAt: string
}

export interface CreditTransactionFilters {
  search?: string
  type?: CreditTransaction['type'] | 'all'
  userId?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}

export interface CreditTransactionListResponse {
  items: CreditTransaction[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface PromoCode {
  id: string
  code: string
  description?: string
  credits: number
  discountPercent?: number
  maxUses?: number
  usedCount: number
  minPurchase?: number
  isActive: boolean
  expiresAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreditStats {
  totalCreditsIssued: number
  totalCreditsUsed: number
  totalRevenue: number
  activeUsers: number
  avgCreditsPerUser: number
  topPackage?: {
    id: string
    name: string
    salesCount: number
  }
}

export interface CreateCreditPackageData {
  name: string
  description?: string
  credits: number
  price: number
  currency?: string
  discount?: number
  isPopular?: boolean
  validityDays?: number
}

export interface UpdateCreditPackageData extends Partial<CreateCreditPackageData> {
  id: string
  isActive?: boolean
}

export interface BulkGrantCreditsData {
  userIds: string[]
  credits: number
  reason: string
}

export interface CreatePromoCodeData {
  code: string
  description?: string
  credits?: number
  discountPercent?: number
  maxUses?: number
  minPurchase?: number
  expiresAt?: string
}

export interface UpdatePromoCodeData extends Partial<CreatePromoCodeData> {
  id: string
  isActive?: boolean
}

// ============================================================================
// Mock Data Generators
// ============================================================================

function generateMockInstitutions(): Institution[] {
  return [
    {
      id: '1',
      name: 'University of Lagos',
      shortName: 'UNILAG',
      type: 'university',
      country: 'Nigeria',
      state: 'Lagos',
      city: 'Lagos',
      email: 'registrar@unilag.edu.ng',
      phone: '+234 1 280 2439',
      website: 'https://unilag.edu.ng',
      status: 'active',
      verificationCount: 4521,
      documentCount: 12893,
      studentCount: 8234,
      joinedAt: '2023-11-01T00:00:00Z',
      lastActiveAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      verifiedAt: '2023-11-15T00:00:00Z',
    },
    {
      id: '2',
      name: 'Obafemi Awolowo University',
      shortName: 'OAU',
      type: 'university',
      country: 'Nigeria',
      state: 'Osun',
      city: 'Ile-Ife',
      email: 'admin@oauife.edu.ng',
      phone: '+234 36 230 290',
      website: 'https://oauife.edu.ng',
      status: 'active',
      verificationCount: 3892,
      documentCount: 9876,
      studentCount: 6123,
      joinedAt: '2024-01-15T00:00:00Z',
      lastActiveAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
      verifiedAt: '2024-01-20T00:00:00Z',
    },
    {
      id: '3',
      name: 'Covenant University',
      shortName: 'CU',
      type: 'university',
      country: 'Nigeria',
      state: 'Ogun',
      city: 'Ota',
      email: 'registrar@covenantuniversity.edu.ng',
      status: 'pending',
      verificationCount: 0,
      documentCount: 0,
      studentCount: 0,
      joinedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    },
    {
      id: '4',
      name: 'University of Ibadan',
      shortName: 'UI',
      type: 'university',
      country: 'Nigeria',
      state: 'Oyo',
      city: 'Ibadan',
      email: 'registrar@ui.edu.ng',
      status: 'active',
      verificationCount: 5623,
      documentCount: 15234,
      studentCount: 9876,
      joinedAt: '2023-09-01T00:00:00Z',
      lastActiveAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      verifiedAt: '2023-09-10T00:00:00Z',
    },
    {
      id: '5',
      name: 'Ahmadu Bello University',
      shortName: 'ABU',
      type: 'university',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Zaria',
      email: 'registrar@abu.edu.ng',
      status: 'suspended',
      verificationCount: 2341,
      documentCount: 6789,
      studentCount: 4321,
      joinedAt: '2023-10-01T00:00:00Z',
      suspendedAt: '2024-11-15T00:00:00Z',
      suspensionReason: 'Pending documentation verification',
    },
    {
      id: '6',
      name: 'Yaba College of Technology',
      shortName: 'YABATECH',
      type: 'polytechnic',
      country: 'Nigeria',
      state: 'Lagos',
      city: 'Lagos',
      email: 'admin@yabatech.edu.ng',
      status: 'active',
      verificationCount: 1234,
      documentCount: 3456,
      studentCount: 2345,
      joinedAt: '2024-03-01T00:00:00Z',
      lastActiveAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      verifiedAt: '2024-03-10T00:00:00Z',
    },
    {
      id: '7',
      name: 'University of Ghana',
      shortName: 'UG',
      type: 'university',
      country: 'Ghana',
      city: 'Accra',
      email: 'registrar@ug.edu.gh',
      status: 'pending',
      verificationCount: 0,
      documentCount: 0,
      studentCount: 0,
      joinedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    },
    {
      id: '8',
      name: 'Federal Polytechnic Nekede',
      shortName: 'FPNO',
      type: 'polytechnic',
      country: 'Nigeria',
      state: 'Imo',
      city: 'Owerri',
      email: 'admin@fpno.edu.ng',
      status: 'rejected',
      verificationCount: 0,
      documentCount: 0,
      studentCount: 0,
      joinedAt: '2024-08-01T00:00:00Z',
    },
  ]
}

function generateMockFAQs(): FAQ[] {
  return [
    {
      id: '1',
      question: 'How do I verify my academic documents?',
      answer: 'To verify your documents, upload them through your dashboard. Our AI will analyze them, and your institution will confirm their authenticity.',
      category: 'Verification',
      order: 1,
      isPublished: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '2',
      question: 'What types of documents can I upload?',
      answer: 'You can upload transcripts, certificates, degree certificates, and other official academic documents in PDF, JPG, or PNG format.',
      category: 'Documents',
      order: 2,
      isPublished: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '3',
      question: 'How much do credits cost?',
      answer: 'Credits are available in various packages. Check our pricing page for current rates and bulk discounts.',
      category: 'Billing',
      order: 3,
      isPublished: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '4',
      question: 'How long does verification take?',
      answer: 'Most verifications are completed within 24-48 hours. Complex cases may take up to 5 business days.',
      category: 'Verification',
      order: 4,
      isPublished: true,
      createdAt: '2024-02-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '5',
      question: 'Can sponsors verify documents on behalf of students?',
      answer: 'Yes, sponsors can request verification of documents shared by their sponsored students using their credit balance.',
      category: 'Sponsors',
      order: 5,
      isPublished: false,
      createdAt: '2024-03-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
  ]
}

function generateMockPages(): StaticPage[] {
  return [
    {
      slug: 'about',
      title: 'About Doculet',
      content: '# About Doculet\n\nDoculet is a leading platform for academic document verification...',
      metaDescription: 'Learn about Doculet, the trusted platform for academic document verification.',
      isPublished: true,
      lastEditedBy: 'Admin User',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-10-15T00:00:00Z',
    },
    {
      slug: 'terms',
      title: 'Terms of Service',
      content: '# Terms of Service\n\nBy using Doculet, you agree to these terms...',
      metaDescription: 'Read the Doculet Terms of Service.',
      isPublished: true,
      lastEditedBy: 'Legal Team',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-09-01T00:00:00Z',
    },
    {
      slug: 'privacy',
      title: 'Privacy Policy',
      content: '# Privacy Policy\n\nYour privacy is important to us...',
      metaDescription: 'Read the Doculet Privacy Policy.',
      isPublished: true,
      lastEditedBy: 'Legal Team',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-09-01T00:00:00Z',
    },
  ]
}

function generateMockEmailTemplates(): EmailTemplate[] {
  return [
    {
      id: '1',
      name: 'Welcome Email',
      slug: 'welcome',
      subject: 'Welcome to Doculet, {{name}}!',
      htmlContent: '<h1>Welcome, {{name}}!</h1><p>Thank you for joining Doculet...</p>',
      textContent: 'Welcome, {{name}}! Thank you for joining Doculet...',
      variables: ['name', 'email'],
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '2',
      name: 'Verification Complete',
      slug: 'verification-complete',
      subject: 'Your document has been verified',
      htmlContent: '<h1>Verification Complete</h1><p>Your {{documentType}} has been verified...</p>',
      textContent: 'Verification Complete. Your {{documentType}} has been verified...',
      variables: ['name', 'documentType', 'verificationDate'],
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '3',
      name: 'Password Reset',
      slug: 'password-reset',
      subject: 'Reset your Doculet password',
      htmlContent: '<h1>Password Reset</h1><p>Click the link below to reset your password...</p>',
      textContent: 'Password Reset. Click the link to reset your password...',
      variables: ['name', 'resetLink'],
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '4',
      name: 'Low Credit Warning',
      slug: 'low-credit',
      subject: 'Your credit balance is running low',
      htmlContent: '<h1>Low Credit Warning</h1><p>Your balance is {{balance}} credits...</p>',
      textContent: 'Low Credit Warning. Your balance is {{balance}} credits...',
      variables: ['name', 'balance'],
      isActive: false,
      createdAt: '2024-03-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
  ]
}

function generateMockAnnouncements(): Announcement[] {
  return [
    {
      id: '1',
      title: 'System Maintenance',
      message: 'Scheduled maintenance on January 15th from 2:00 AM to 4:00 AM WAT.',
      type: 'warning',
      targetRoles: ['student', 'university', 'sponsor'],
      isActive: true,
      startDate: '2025-01-10T00:00:00Z',
      endDate: '2025-01-16T00:00:00Z',
      createdAt: '2025-01-05T00:00:00Z',
      updatedAt: '2025-01-05T00:00:00Z',
    },
    {
      id: '2',
      title: 'New Feature: Bulk Verification',
      message: 'Universities can now verify multiple documents at once!',
      type: 'info',
      targetRoles: ['university'],
      isActive: true,
      createdAt: '2024-12-01T00:00:00Z',
      updatedAt: '2024-12-01T00:00:00Z',
    },
  ]
}

function generateMockCreditPackages(): CreditPackage[] {
  return [
    {
      id: '1',
      name: 'Starter',
      description: 'Perfect for individual students',
      credits: 10,
      price: 5000,
      currency: 'NGN',
      isPopular: false,
      isActive: true,
      validityDays: 365,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '2',
      name: 'Standard',
      description: 'Most popular choice',
      credits: 50,
      price: 20000,
      currency: 'NGN',
      discount: 20,
      isPopular: true,
      isActive: true,
      validityDays: 365,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '3',
      name: 'Premium',
      description: 'Best value for frequent users',
      credits: 100,
      price: 35000,
      currency: 'NGN',
      discount: 30,
      isPopular: false,
      isActive: true,
      validityDays: 365,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '4',
      name: 'Enterprise',
      description: 'For organizations and sponsors',
      credits: 500,
      price: 150000,
      currency: 'NGN',
      discount: 40,
      isPopular: false,
      isActive: true,
      validityDays: 730,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '5',
      name: 'Trial',
      description: 'Free trial package',
      credits: 3,
      price: 0,
      currency: 'NGN',
      isPopular: false,
      isActive: false,
      validityDays: 30,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
  ]
}

function generateMockCreditTransactions(): CreditTransaction[] {
  const now = Date.now()
  return [
    {
      id: '1',
      userId: 'user-1',
      userName: 'Adaeze Okonkwo',
      userEmail: 'adaeze@student.edu.ng',
      type: 'purchase',
      amount: 50,
      balanceBefore: 10,
      balanceAfter: 60,
      description: 'Purchased Standard package',
      packageId: '2',
      createdAt: new Date(now - 1000 * 60 * 30).toISOString(),
    },
    {
      id: '2',
      userId: 'user-2',
      userName: 'Oluwaseun Bakare',
      userEmail: 'oluwaseun@student.edu.ng',
      type: 'usage',
      amount: -1,
      balanceBefore: 25,
      balanceAfter: 24,
      description: 'Verification request',
      createdAt: new Date(now - 1000 * 60 * 60).toISOString(),
    },
    {
      id: '3',
      userId: 'user-3',
      userName: 'Dangote Foundation',
      userEmail: 'support@dangote-foundation.org',
      type: 'grant',
      amount: 200,
      balanceBefore: 300,
      balanceAfter: 500,
      description: 'Promotional credit grant',
      adminId: 'admin-1',
      adminName: 'System Admin',
      createdAt: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: '4',
      userId: 'user-1',
      userName: 'Adaeze Okonkwo',
      userEmail: 'adaeze@student.edu.ng',
      type: 'promo',
      amount: 10,
      balanceBefore: 60,
      balanceAfter: 70,
      description: 'Promo code: WELCOME2024',
      promoCodeId: '1',
      createdAt: new Date(now - 1000 * 60 * 60 * 3).toISOString(),
    },
    {
      id: '5',
      userId: 'user-4',
      userName: 'TechStart Nigeria',
      userEmail: 'hello@techstart.ng',
      type: 'refund',
      amount: 25,
      balanceBefore: 50,
      balanceAfter: 75,
      description: 'Refund for failed verification',
      adminId: 'admin-1',
      adminName: 'System Admin',
      createdAt: new Date(now - 1000 * 60 * 60 * 5).toISOString(),
    },
  ]
}

function generateMockPromoCodes(): PromoCode[] {
  return [
    {
      id: '1',
      code: 'WELCOME2024',
      description: 'Welcome bonus for new users',
      credits: 10,
      maxUses: 1000,
      usedCount: 456,
      isActive: true,
      expiresAt: '2025-12-31T23:59:59Z',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '2',
      code: 'STUDENT25',
      description: '25% discount for students',
      credits: 0,
      discountPercent: 25,
      maxUses: 500,
      usedCount: 123,
      minPurchase: 10000,
      isActive: true,
      expiresAt: '2025-06-30T23:59:59Z',
      createdAt: '2024-03-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '3',
      code: 'SPONSOR50',
      description: '50 free credits for sponsors',
      credits: 50,
      maxUses: 100,
      usedCount: 45,
      isActive: true,
      expiresAt: '2025-03-31T23:59:59Z',
      createdAt: '2024-06-01T00:00:00Z',
      updatedAt: '2024-06-15T00:00:00Z',
    },
    {
      id: '4',
      code: 'EXPIRED2023',
      description: 'Old promo code',
      credits: 5,
      maxUses: 100,
      usedCount: 100,
      isActive: false,
      expiresAt: '2023-12-31T23:59:59Z',
      createdAt: '2023-01-01T00:00:00Z',
      updatedAt: '2023-12-31T00:00:00Z',
    },
  ]
}

function generateMockCreditStats(): CreditStats {
  return {
    totalCreditsIssued: 125000,
    totalCreditsUsed: 89000,
    totalRevenue: 4500000,
    activeUsers: 2341,
    avgCreditsPerUser: 53.4,
    topPackage: {
      id: '2',
      name: 'Standard',
      salesCount: 1234,
    },
  }
}

// ============================================================================
// Institution Hooks
// ============================================================================

export function useInstitutions(filters?: InstitutionFilters) {
  return useQuery({
    queryKey: adminKeys.institutionsList(filters),
    queryFn: async (): Promise<InstitutionListResponse> => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))

      let items = generateMockInstitutions()

      // Apply filters
      if (filters?.search) {
        const search = filters.search.toLowerCase()
        items = items.filter(
          (i) =>
            i.name.toLowerCase().includes(search) ||
            i.shortName?.toLowerCase().includes(search) ||
            i.email.toLowerCase().includes(search)
        )
      }
      if (filters?.status && filters.status !== 'all') {
        items = items.filter((i) => i.status === filters.status)
      }
      if (filters?.country) {
        items = items.filter((i) => i.country === filters.country)
      }
      if (filters?.type && filters.type !== 'all') {
        items = items.filter((i) => i.type === filters.type)
      }

      return {
        items,
        total: items.length,
        page: filters?.page ?? 1,
        limit: filters?.limit ?? 10,
        hasMore: false,
      }
    },
  })
}

export function useInstitution(id: string) {
  return useQuery({
    queryKey: adminKeys.institution(id),
    queryFn: async (): Promise<Institution | null> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const institutions = generateMockInstitutions()
      return institutions.find((i) => i.id === id) ?? null
    },
    enabled: !!id,
  })
}

export function useInstitutionActivity(id: string) {
  return useQuery({
    queryKey: adminKeys.institutionActivity(id),
    queryFn: async (): Promise<InstitutionActivity[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      // Return mock activity data
      return [
        {
          id: '1',
          institutionId: id,
          type: 'verification',
          description: 'Verified transcript for student',
          createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
        },
        {
          id: '2',
          institutionId: id,
          type: 'student_registration',
          description: 'New student registered',
          createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
        },
      ]
    },
    enabled: !!id,
  })
}

export function useCreateInstitution() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateInstitutionData): Promise<Institution> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        ...data,
        id: `inst-${Date.now()}`,
        status: 'pending',
        verificationCount: 0,
        documentCount: 0,
        studentCount: 0,
        joinedAt: new Date().toISOString(),
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.institutions() })
    },
  })
}

export function useUpdateInstitutionStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UpdateInstitutionStatusData): Promise<Institution> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const institutions = generateMockInstitutions()
      const institution = institutions.find((i) => i.id === data.institutionId)
      if (!institution) throw new Error('Institution not found')
      return {
        ...institution,
        status: data.status,
        suspensionReason: data.reason,
        suspendedAt: data.status === 'suspended' ? new Date().toISOString() : undefined,
        verifiedAt: data.status === 'active' ? new Date().toISOString() : institution.verifiedAt,
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.institutions() })
      queryClient.invalidateQueries({ queryKey: adminKeys.institution(variables.institutionId) })
    },
  })
}

// ============================================================================
// Content (CMS) Hooks
// ============================================================================

export function useFAQs() {
  return useQuery({
    queryKey: adminKeys.faqs(),
    queryFn: async (): Promise<FAQ[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockFAQs()
    },
  })
}

export function useFAQ(id: string) {
  return useQuery({
    queryKey: adminKeys.faq(id),
    queryFn: async (): Promise<FAQ | null> => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const faqs = generateMockFAQs()
      return faqs.find((f) => f.id === id) ?? null
    },
    enabled: !!id,
  })
}

export function useCreateFAQ() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateFAQData): Promise<FAQ> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        ...data,
        id: `faq-${Date.now()}`,
        order: data.order ?? 0,
        isPublished: data.isPublished ?? false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.faqs() })
    },
  })
}

export function useUpdateFAQ() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UpdateFAQData): Promise<FAQ> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const faqs = generateMockFAQs()
      const faq = faqs.find((f) => f.id === data.id)
      if (!faq) throw new Error('FAQ not found')
      return {
        ...faq,
        ...data,
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.faqs() })
      queryClient.invalidateQueries({ queryKey: adminKeys.faq(variables.id) })
    },
  })
}

export function useDeleteFAQ() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_id: string): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.faqs() })
    },
  })
}

export function useStaticPages() {
  return useQuery({
    queryKey: adminKeys.pages(),
    queryFn: async (): Promise<StaticPage[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockPages()
    },
  })
}

export function useStaticPage(slug: string) {
  return useQuery({
    queryKey: adminKeys.page(slug),
    queryFn: async (): Promise<StaticPage | null> => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const pages = generateMockPages()
      return pages.find((p) => p.slug === slug) ?? null
    },
    enabled: !!slug,
  })
}

export function useUpdateStaticPage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UpdatePageData): Promise<StaticPage> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const pages = generateMockPages()
      const page = pages.find((p) => p.slug === data.slug)
      if (!page) throw new Error('Page not found')
      return {
        ...page,
        ...data,
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.pages() })
      queryClient.invalidateQueries({ queryKey: adminKeys.page(variables.slug) })
    },
  })
}

export function useEmailTemplates() {
  return useQuery({
    queryKey: adminKeys.emailTemplates(),
    queryFn: async (): Promise<EmailTemplate[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockEmailTemplates()
    },
  })
}

export function useEmailTemplate(id: string) {
  return useQuery({
    queryKey: adminKeys.emailTemplate(id),
    queryFn: async (): Promise<EmailTemplate | null> => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const templates = generateMockEmailTemplates()
      return templates.find((t) => t.id === id) ?? null
    },
    enabled: !!id,
  })
}

export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UpdateEmailTemplateData): Promise<EmailTemplate> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const templates = generateMockEmailTemplates()
      const template = templates.find((t) => t.id === data.id)
      if (!template) throw new Error('Template not found')
      return {
        ...template,
        ...data,
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.emailTemplates() })
      queryClient.invalidateQueries({ queryKey: adminKeys.emailTemplate(variables.id) })
    },
  })
}

export function useAnnouncements() {
  return useQuery({
    queryKey: adminKeys.announcements(),
    queryFn: async (): Promise<Announcement[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockAnnouncements()
    },
  })
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateAnnouncementData): Promise<Announcement> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        ...data,
        id: `ann-${Date.now()}`,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.announcements() })
    },
  })
}

export function useUpdateAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UpdateAnnouncementData): Promise<Announcement> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const announcements = generateMockAnnouncements()
      const announcement = announcements.find((a) => a.id === data.id)
      if (!announcement) throw new Error('Announcement not found')
      return {
        ...announcement,
        ...data,
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.announcements() })
    },
  })
}

export function useDeleteAnnouncement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_id: string): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.announcements() })
    },
  })
}

// ============================================================================
// Credit System Hooks
// ============================================================================

export function useCreditPackages() {
  return useQuery({
    queryKey: adminKeys.creditPackages(),
    queryFn: async (): Promise<CreditPackage[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockCreditPackages()
    },
  })
}

export function useCreditPackage(id: string) {
  return useQuery({
    queryKey: adminKeys.creditPackage(id),
    queryFn: async (): Promise<CreditPackage | null> => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const packages = generateMockCreditPackages()
      return packages.find((p) => p.id === id) ?? null
    },
    enabled: !!id,
  })
}

export function useCreateCreditPackage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreateCreditPackageData): Promise<CreditPackage> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        ...data,
        id: `pkg-${Date.now()}`,
        currency: data.currency ?? 'NGN',
        isPopular: data.isPopular ?? false,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.creditPackages() })
    },
  })
}

export function useUpdateCreditPackage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UpdateCreditPackageData): Promise<CreditPackage> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const packages = generateMockCreditPackages()
      const pkg = packages.find((p) => p.id === data.id)
      if (!pkg) throw new Error('Package not found')
      return {
        ...pkg,
        ...data,
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.creditPackages() })
      queryClient.invalidateQueries({ queryKey: adminKeys.creditPackage(variables.id) })
    },
  })
}

export function useDeleteCreditPackage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_id: string): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.creditPackages() })
    },
  })
}

export function useCreditTransactions(filters?: CreditTransactionFilters) {
  return useQuery({
    queryKey: adminKeys.creditTransactions(filters),
    queryFn: async (): Promise<CreditTransactionListResponse> => {
      await new Promise((resolve) => setTimeout(resolve, 500))

      let items = generateMockCreditTransactions()

      // Apply filters
      if (filters?.search) {
        const search = filters.search.toLowerCase()
        items = items.filter(
          (t) =>
            t.userName?.toLowerCase().includes(search) ||
            t.userEmail?.toLowerCase().includes(search) ||
            t.description?.toLowerCase().includes(search)
        )
      }
      if (filters?.type && filters.type !== 'all') {
        items = items.filter((t) => t.type === filters.type)
      }
      if (filters?.userId) {
        items = items.filter((t) => t.userId === filters.userId)
      }

      return {
        items,
        total: items.length,
        page: filters?.page ?? 1,
        limit: filters?.limit ?? 20,
        hasMore: false,
      }
    },
  })
}

export function useBulkGrantCredits() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: BulkGrantCreditsData): Promise<{ successCount: number; failedCount: number }> => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return {
        successCount: data.userIds.length,
        failedCount: 0,
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.creditTransactions() })
      queryClient.invalidateQueries({ queryKey: adminKeys.creditStats() })
    },
  })
}

export function usePromoCodes() {
  return useQuery({
    queryKey: adminKeys.promoCodes(),
    queryFn: async (): Promise<PromoCode[]> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockPromoCodes()
    },
  })
}

export function usePromoCode(id: string) {
  return useQuery({
    queryKey: adminKeys.promoCode(id),
    queryFn: async (): Promise<PromoCode | null> => {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const codes = generateMockPromoCodes()
      return codes.find((c) => c.id === id) ?? null
    },
    enabled: !!id,
  })
}

export function useCreatePromoCode() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: CreatePromoCodeData): Promise<PromoCode> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        ...data,
        credits: data.credits ?? 0,
        id: `promo-${Date.now()}`,
        usedCount: 0,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.promoCodes() })
    },
  })
}

export function useUpdatePromoCode() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: UpdatePromoCodeData): Promise<PromoCode> => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      const codes = generateMockPromoCodes()
      const code = codes.find((c) => c.id === data.id)
      if (!code) throw new Error('Promo code not found')
      return {
        ...code,
        ...data,
        updatedAt: new Date().toISOString(),
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminKeys.promoCodes() })
      queryClient.invalidateQueries({ queryKey: adminKeys.promoCode(variables.id) })
    },
  })
}

export function useDeletePromoCode() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (_id: string): Promise<void> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.promoCodes() })
    },
  })
}

export function useCreditStats() {
  return useQuery({
    queryKey: adminKeys.creditStats(),
    queryFn: async (): Promise<CreditStats> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockCreditStats()
    },
  })
}
