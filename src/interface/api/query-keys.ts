/**
 * Query Keys Factory
 *
 * Type-safe, callable query key factories for React Query.
 * All keys are properly callable functions to avoid the "not callable" TypeScript error.
 */

/**
 * Generic filter types for queries
 */
export interface DocumentFilters {
  status?: string
  type?: string
  dateFrom?: string
  dateTo?: string
}

export interface VerificationFilters {
  status?: string
  tier?: string
  dateFrom?: string
  dateTo?: string
}

export interface ApplicationFilters {
  status?: string
  university?: string
  dateFrom?: string
  dateTo?: string
}

export interface UserFilters {
  role?: string
  status?: string
  search?: string
}

/**
 * Student query keys
 */
export const studentKeys = {
  all: () => ['student'] as const,
  dashboard: () => ['student', 'dashboard'] as const,

  documents: {
    all: () => ['student', 'documents'] as const,
    list: (filters?: DocumentFilters) =>
      ['student', 'documents', 'list', filters] as const,
    detail: (id: string) => ['student', 'documents', 'detail', id] as const,
    upload: () => ['student', 'documents', 'upload'] as const,
  },

  verifications: {
    all: () => ['student', 'verifications'] as const,
    list: (filters?: VerificationFilters) =>
      ['student', 'verifications', 'list', filters] as const,
    detail: (id: string) => ['student', 'verifications', 'detail', id] as const,
  },

  shareLinks: {
    all: () => ['student', 'share-links'] as const,
    list: () => ['student', 'share-links', 'list'] as const,
    detail: (token: string) => ['student', 'share-links', 'detail', token] as const,
  },

  sponsors: {
    all: () => ['student', 'sponsors'] as const,
    list: () => ['student', 'sponsors', 'list'] as const,
  },

  applications: {
    all: () => ['student', 'applications'] as const,
    list: (filters?: ApplicationFilters) =>
      ['student', 'applications', 'list', filters] as const,
    detail: (id: string) => ['student', 'applications', 'detail', id] as const,
  },

  profile: () => ['student', 'profile'] as const,
  settings: () => ['student', 'settings'] as const,
  notifications: () => ['student', 'notifications'] as const,
  credits: () => ['student', 'credits'] as const,
} as const

/**
 * Sponsor query keys
 */
export const sponsorKeys = {
  all: () => ['sponsor'] as const,
  dashboard: () => ['sponsor', 'dashboard'] as const,

  students: {
    all: () => ['sponsor', 'students'] as const,
    list: () => ['sponsor', 'students', 'list'] as const,
    detail: (id: string) => ['sponsor', 'students', 'detail', id] as const,
  },

  attestations: {
    all: () => ['sponsor', 'attestations'] as const,
    list: () => ['sponsor', 'attestations', 'list'] as const,
    detail: (id: string) => ['sponsor', 'attestations', 'detail', id] as const,
    pending: () => ['sponsor', 'attestations', 'pending'] as const,
  },

  documents: {
    all: () => ['sponsor', 'documents'] as const,
    list: () => ['sponsor', 'documents', 'list'] as const,
  },

  profile: () => ['sponsor', 'profile'] as const,
  settings: () => ['sponsor', 'settings'] as const,
  notifications: () => ['sponsor', 'notifications'] as const,
} as const

/**
 * University query keys
 */
export const universityKeys = {
  all: () => ['university'] as const,
  dashboard: () => ['university', 'dashboard'] as const,

  applications: {
    all: () => ['university', 'applications'] as const,
    list: (filters?: ApplicationFilters) =>
      ['university', 'applications', 'list', filters] as const,
    detail: (id: string) => ['university', 'applications', 'detail', id] as const,
    pending: () => ['university', 'applications', 'pending'] as const,
    statistics: () => ['university', 'applications', 'statistics'] as const,
  },

  verifications: {
    all: () => ['university', 'verifications'] as const,
    list: (filters?: VerificationFilters) =>
      ['university', 'verifications', 'list', filters] as const,
    detail: (id: string) => ['university', 'verifications', 'detail', id] as const,
    byToken: (token: string) =>
      ['university', 'verifications', 'token', token] as const,
  },

  students: {
    all: () => ['university', 'students'] as const,
    list: () => ['university', 'students', 'list'] as const,
  },

  apiKeys: {
    all: () => ['university', 'api-keys'] as const,
    list: () => ['university', 'api-keys', 'list'] as const,
  },

  analytics: () => ['university', 'analytics'] as const,
  profile: () => ['university', 'profile'] as const,
  settings: () => ['university', 'settings'] as const,
  team: () => ['university', 'team'] as const,
} as const

/**
 * Admin query keys
 */
export const adminKeys = {
  all: () => ['admin'] as const,
  dashboard: () => ['admin', 'dashboard'] as const,

  users: {
    all: () => ['admin', 'users'] as const,
    list: (filters?: UserFilters) => ['admin', 'users', 'list', filters] as const,
    detail: (id: string) => ['admin', 'users', 'detail', id] as const,
  },

  verifications: {
    all: () => ['admin', 'verifications'] as const,
    list: (filters?: VerificationFilters) =>
      ['admin', 'verifications', 'list', filters] as const,
    detail: (id: string) => ['admin', 'verifications', 'detail', id] as const,
    queue: () => ['admin', 'verifications', 'queue'] as const,
  },

  fraud: {
    all: () => ['admin', 'fraud'] as const,
    queue: () => ['admin', 'fraud', 'queue'] as const,
    network: () => ['admin', 'fraud', 'network'] as const,
  },

  analytics: {
    all: () => ['admin', 'analytics'] as const,
    overview: () => ['admin', 'analytics', 'overview'] as const,
    revenue: () => ['admin', 'analytics', 'revenue'] as const,
    users: () => ['admin', 'analytics', 'users'] as const,
  },

  settings: () => ['admin', 'settings'] as const,
  audit: () => ['admin', 'audit'] as const,
} as const

/**
 * Auth query keys
 */
export const authKeys = {
  session: () => ['auth', 'session'] as const,
  user: () => ['auth', 'user'] as const,
  profile: () => ['auth', 'profile'] as const,
} as const

/**
 * Combined query keys export
 */
export const queryKeys = {
  student: studentKeys,
  sponsor: sponsorKeys,
  university: universityKeys,
  admin: adminKeys,
  auth: authKeys,
} as const
