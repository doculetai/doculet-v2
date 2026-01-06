# Admin Hooks Migration Plan

This document outlines the migration plan for admin React Query hooks from mock data to real API implementations.

## Overview

The admin hooks in `/src/lib/react-query/hooks/admin.ts` currently use mock data generators instead of real API calls. This document details what needs to be migrated and the required API endpoints.

## Current State

All admin hooks use mock data generators that return hardcoded data with simulated delays. This includes:

- **8 Mock Data Generators**
- **35+ Hooks** (queries and mutations)
- **3 Major Feature Areas**: Institutions, CMS Content, Credits

---

## Institution Management Hooks

### Query Hooks (Need Real API Endpoints)

| Hook | Current Implementation | Required API Endpoint | Notes |
|------|----------------------|----------------------|-------|
| `useInstitutions(filters)` | `generateMockInstitutions()` with filtering | `GET /api/v2/admin/institutions` | Needs pagination, search, status/type filters |
| `useInstitution(id)` | `generateMockInstitutions().find()` | `GET /api/v2/admin/institutions/[id]` | Single institution details |
| `useInstitutionActivity(id)` | Returns hardcoded activity array | `GET /api/v2/admin/institutions/[id]/activity` | Activity log for institution |

### Mutation Hooks (Need Real API Endpoints)

| Hook | Current Implementation | Required API Endpoint | Notes |
|------|----------------------|----------------------|-------|
| `useCreateInstitution()` | Returns mock object with new ID | `POST /api/v2/admin/institutions` | Create new institution |
| `useUpdateInstitutionStatus()` | Updates mock institution | `PATCH /api/v2/admin/institutions/[id]/status` | Change status (active/suspended/etc) |

### Required Database Tables

- `institutions` - Institution records
- `institution_activity` - Activity log entries

---

## CMS Content Hooks

### FAQ Management

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `useFAQs()` | `generateMockFAQs()` | `GET /api/v2/admin/content/faqs` |
| `useFAQ(id)` | Find in mock array | `GET /api/v2/admin/content/faqs/[id]` |
| `useCreateFAQ()` | Returns mock FAQ | `POST /api/v2/admin/content/faqs` |
| `useUpdateFAQ()` | Updates mock FAQ | `PATCH /api/v2/admin/content/faqs/[id]` |
| `useDeleteFAQ()` | No-op | `DELETE /api/v2/admin/content/faqs/[id]` |

### Static Pages Management

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `useStaticPages()` | `generateMockPages()` | `GET /api/v2/admin/content/pages` |
| `useStaticPage(slug)` | Find in mock array | `GET /api/v2/admin/content/pages/[slug]` |
| `useUpdateStaticPage()` | Updates mock page | `PUT /api/v2/admin/content/pages/[slug]` |

### Email Templates Management

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `useEmailTemplates()` | `generateMockEmailTemplates()` | `GET /api/v2/admin/content/email-templates` |
| `useEmailTemplate(id)` | Find in mock array | `GET /api/v2/admin/content/email-templates/[id]` |
| `useUpdateEmailTemplate()` | Updates mock template | `PATCH /api/v2/admin/content/email-templates/[id]` |

### Announcements Management

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `useAnnouncements()` | `generateMockAnnouncements()` | `GET /api/v2/admin/content/announcements` |
| `useCreateAnnouncement()` | Returns mock announcement | `POST /api/v2/admin/content/announcements` |
| `useUpdateAnnouncement()` | Updates mock announcement | `PATCH /api/v2/admin/content/announcements/[id]` |
| `useDeleteAnnouncement()` | No-op | `DELETE /api/v2/admin/content/announcements/[id]` |

### Required Database Tables

- `faqs` - FAQ entries
- `static_pages` - CMS pages (about, terms, privacy, etc.)
- `email_templates` - Email template definitions
- `announcements` - System announcements

---

## Credit System Hooks

### Credit Package Management

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `useCreditPackages()` | `generateMockCreditPackages()` | `GET /api/v2/admin/credits/packages` |
| `useCreditPackage(id)` | Find in mock array | `GET /api/v2/admin/credits/packages/[id]` |
| `useCreateCreditPackage()` | Returns mock package | `POST /api/v2/admin/credits/packages` |
| `useUpdateCreditPackage()` | Updates mock package | `PATCH /api/v2/admin/credits/packages/[id]` |
| `useDeleteCreditPackage()` | No-op | `DELETE /api/v2/admin/credits/packages/[id]` |

### Credit Transactions

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `useCreditTransactions(filters)` | `generateMockCreditTransactions()` | `GET /api/v2/admin/credits/transactions` |
| `useBulkGrantCredits()` | Returns mock success count | `POST /api/v2/admin/credits/grant` |

### Promo Codes

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `usePromoCodes()` | `generateMockPromoCodes()` | `GET /api/v2/admin/credits/promo-codes` |
| `usePromoCode(id)` | Find in mock array | `GET /api/v2/admin/credits/promo-codes/[id]` |
| `useCreatePromoCode()` | Returns mock code | `POST /api/v2/admin/credits/promo-codes` |
| `useUpdatePromoCode()` | Updates mock code | `PATCH /api/v2/admin/credits/promo-codes/[id]` |
| `useDeletePromoCode()` | No-op | `DELETE /api/v2/admin/credits/promo-codes/[id]` |

### Credit Statistics

| Hook | Current Implementation | Required API Endpoint |
|------|----------------------|----------------------|
| `useCreditStats()` | `generateMockCreditStats()` | `GET /api/v2/admin/credits/stats` |

### Required Database Tables

- `credit_packages` - Package definitions (may already exist)
- `credit_transactions` - Transaction log (may already exist)
- `promo_codes` - Promotional codes

---

## Implementation Priority

### Phase 1: Core Admin Functions (High Priority)
1. Institution management (required for university onboarding)
2. Credit package management (required for monetization)
3. Credit statistics (required for admin dashboard)

### Phase 2: Content Management (Medium Priority)
4. FAQ management
5. Static pages
6. Announcements

### Phase 3: Advanced Features (Lower Priority)
7. Email templates
8. Promo codes
9. Institution activity logs
10. Bulk credit operations

---

## Migration Steps for Each Hook

1. **Create API Route**
   - Create route in `/src/app/api/v2/admin/[feature]/route.ts`
   - Implement authentication (admin role check)
   - Add input validation with Zod

2. **Create/Use Application Layer**
   - Create query/command in `/src/application/[domain]/`
   - Implement handler with repository dependency
   - Register in mediator factory

3. **Create/Update Repository**
   - Add repository interface in `/src/domain/[domain]/repositories/`
   - Implement Supabase repository in `/src/infrastructure/persistence/supabase/`

4. **Update Hook**
   - Replace mock data generator with fetch call
   - Handle loading/error states
   - Keep query key structure for cache invalidation

---

## Example Migration: useCreditStats

### Before (Mock)
```typescript
export function useCreditStats() {
  return useQuery({
    queryKey: adminKeys.creditStats(),
    queryFn: async (): Promise<CreditStats> => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return generateMockCreditStats()
    },
  })
}
```

### After (Real API)
```typescript
export function useCreditStats() {
  return useQuery({
    queryKey: adminKeys.creditStats(),
    queryFn: async (): Promise<CreditStats> => {
      const response = await fetch('/api/v2/admin/credits/stats')
      if (!response.ok) {
        throw new Error('Failed to fetch credit stats')
      }
      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch credit stats')
      }
      return data.data
    },
  })
}
```

---

## Notes

1. **Authentication**: All admin endpoints must verify the user has admin role
2. **Error Handling**: Maintain consistent error response format
3. **Cache Invalidation**: Query keys are already well-structured for cache management
4. **Type Safety**: API responses should match existing TypeScript interfaces
5. **Testing**: Add integration tests for each new API endpoint

---

## Estimated Effort

| Phase | Hooks | API Routes | Est. Hours |
|-------|-------|------------|------------|
| Phase 1 | 9 hooks | 6 routes | 16-24 hrs |
| Phase 2 | 14 hooks | 10 routes | 20-30 hrs |
| Phase 3 | 12 hooks | 8 routes | 16-24 hrs |
| **Total** | **35 hooks** | **24 routes** | **52-78 hrs** |
