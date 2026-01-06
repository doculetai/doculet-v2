# Remaining Phases: Connect All Personas to APIs

## ✅ Completed: Student Persona (Phase 1-4)
- Phase 1: Verifications Page ✅
- Phase 2: Share Links Page ✅
- Phase 3: Document Detail Page ✅
- Phase 4: Profile Page ✅

---

## 📋 Phase 5: Sponsor Persona

### Pages Using Mock Data (11 pages):
1. **`/sponsor/verifications`** - Verification tracking (mock data)
2. **`/sponsor/attestations`** - Attestations list (mock data)
3. **`/sponsor/attestations/[id]`** - Attestation detail (mock data)
4. **`/sponsor/attestations/history`** - Attestation history (mock data)
5. **`/sponsor/invitations`** - Invitations list (mock data)
6. **`/sponsor/documents`** - Documents list (mock data)
7. **`/sponsor/analytics`** - Analytics dashboard (mock data)
8. **`/sponsor/transactions`** - Transaction history (mock data)
9. **`/sponsor/wallet`** - Wallet page (mock data)
10. **`/sponsor/disbursements`** - Disbursements (mock data)
11. **`/sponsor/students/[id]`** - Student detail (mock data)

### Pages Already Using APIs:
- ✅ `/sponsor` - Dashboard (uses API)
- ✅ `/sponsor/students` - Students list (uses `useSponsorships`)

### Implementation Plan:

#### Phase 5.1: Verifications Page
- **Query**: Use existing `GetUserDocumentVerificationsQuery` (same as student)
- **API**: `/api/v2/verifications` (already exists)
- **Hook**: `useVerifications` (already exists)
- **Update**: Replace mock data with API call

#### Phase 5.2: Attestations Pages
- **Query**: Check if `GetUserAttestationsQuery` exists
- **API**: `/api/v2/attestations` (check if exists)
- **Hook**: `useAttestations` (already exists)
- **Update**: Replace mock data with API calls

#### Phase 5.3: Invitations Page
- **Query**: Check if `GetUserInvitationsQuery` exists
- **API**: `/api/v2/invitations` (check if exists)
- **Hook**: `useInvitations` (already exists)
- **Update**: Replace mock data with API call

#### Phase 5.4: Documents Page
- **Query**: Use existing `GetUserDocumentsQuery`
- **API**: `/api/v2/documents` (already exists)
- **Hook**: `useDocuments` (already exists)
- **Update**: Replace mock data with API call

#### Phase 5.5: Analytics Page
- **Query**: Check if `GetSponsorAnalyticsQuery` exists
- **API**: `/api/v2/sponsor/analytics` (check if exists)
- **Hook**: `useSponsorAnalytics` (already exists)
- **Update**: Replace mock data with API call

#### Phase 5.6: Transactions Page
- **Query**: Use existing transaction queries
- **API**: `/api/v2/transactions` (already exists)
- **Hook**: `useTransactions` (already exists)
- **Update**: Replace mock data with API call

#### Phase 5.7: Wallet Page
- **Query**: Use existing wallet queries
- **API**: `/api/v2/wallet` (already exists)
- **Hook**: `useWalletBalance`, `useTransactions` (already exist)
- **Update**: Replace mock data with API calls

#### Phase 5.8: Disbursements Page
- **Query**: Check if disbursement queries exist
- **API**: `/api/v2/disbursements` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 5.9: Student Detail Page
- **Query**: Use existing sponsorship queries
- **API**: `/api/v2/sponsorships/[id]` (check if exists)
- **Hook**: `useSponsorship` (check if exists)
- **Update**: Replace mock data with API call

---

## 📋 Phase 6: University Persona

### Pages Using Mock Data (8 pages):
1. **`/university/applications`** - ✅ Already uses API (`useApplications`)
2. **`/university/students`** - Students list (mock data)
3. **`/university/programs`** - Programs list (mock data)
4. **`/university/verify`** - Verify documents (mock data)
5. **`/university/analytics`** - Analytics dashboard (mock data)
6. **`/university/reports`** - Reports (mock data)
7. **`/university/verifications/[id]`** - Verification detail (mock data)
8. **`/university/team`** - Team management (mock data)
9. **`/university/api`** - API keys (mock data)

### Pages Already Using APIs:
- ✅ `/university` - Dashboard (uses API)
- ✅ `/university/applications` - Applications (uses `useApplications`)

### Implementation Plan:

#### Phase 6.1: Students Page
- **Query**: Check if `GetUniversityStudentsQuery` exists
- **API**: `/api/v2/university/students` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 6.2: Programs Page
- **Query**: `GetProgramsQuery` (already exists)
- **API**: `/api/v2/programs` (check if exists)
- **Hook**: `usePrograms` (already exists)
- **Update**: Replace mock data with API call

#### Phase 6.3: Verify Page
- **Query**: Use existing verification queries
- **API**: `/api/v2/verifications` (already exists)
- **Hook**: `useVerifications`, `useVerificationQueue` (already exist)
- **Update**: Replace mock data with API calls

#### Phase 6.4: Analytics Page
- **Query**: Check if `GetUniversityAnalyticsQuery` exists
- **API**: `/api/v2/university/analytics` (check if exists)
- **Hook**: `useUniversityAnalytics` (already exists)
- **Update**: Replace mock data with API call

#### Phase 6.5: Reports Page
- **Query**: Check if report queries exist
- **API**: `/api/v2/university/reports` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 6.6: Verification Detail Page
- **Query**: `GetVerificationByIdQuery` (already exists)
- **API**: `/api/v2/verifications/[id]` (check if exists)
- **Hook**: `useVerification` (already exists)
- **Update**: Replace mock data with API call

#### Phase 6.7: Team Page
- **Query**: Check if team queries exist
- **API**: `/api/v2/university/team` (check if exists)
- **Hook**: `useTeamMembers` (already exists)
- **Update**: Replace mock data with API call

#### Phase 6.8: API Keys Page
- **Query**: Check if API key queries exist
- **API**: `/api/v2/university/api-keys` (check if exists)
- **Hook**: `useApiKeys` (already exists)
- **Update**: Replace mock data with API call

---

## 📋 Phase 7: Admin Persona

### Pages Using Mock Data (14 pages):
1. **`/admin/verifications`** - Verification queue (mock data)
2. **`/admin/documents`** - Document management (mock data)
3. **`/admin/transactions`** - Financial transactions (mock data)
4. **`/admin/analytics`** - Analytics dashboard (mock data)
5. **`/admin/revenue`** - Revenue analytics (mock data)
6. **`/admin/fraud`** - Fraud queue (mock data)
7. **`/admin/audit`** - Audit logs (mock data)
8. **`/admin/support`** - Support tickets (mock data)
9. **`/admin/agents`** - AI agent management (mock data)
10. **`/admin/sso`** - SSO configuration (mock data)
11. **`/admin/features`** - Feature flags (mock data)
12. **`/admin/platform`** - Platform integrations (mock data)
13. **`/admin/security`** - Security settings (mock data)
14. **`/admin/users/[id]`** - User detail (mock data)

### Pages Already Using APIs:
- ✅ `/admin` - Dashboard (uses API)
- ✅ `/admin/users` - Users list (uses `useAdminUsers`)

### Implementation Plan:

#### Phase 7.1: Verifications Page
- **Query**: Use existing verification queries
- **API**: `/api/v2/verifications` (already exists)
- **Hook**: `useVerificationQueue` (already exists)
- **Update**: Replace mock data with API call

#### Phase 7.2: Documents Page
- **Query**: Use existing document queries
- **API**: `/api/v2/documents` (already exists)
- **Hook**: `useAdminDocuments` (already exists - user just added)
- **Update**: Replace mock data with API call

#### Phase 7.3: Transactions Page
- **Query**: Use existing transaction queries
- **API**: `/api/v2/transactions` (already exists)
- **Hook**: Create admin transaction hook if needed
- **Update**: Replace mock data with API call

#### Phase 7.4: Analytics Page
- **Query**: Check if admin analytics queries exist
- **API**: `/api/v2/admin/analytics` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 7.5: Revenue Page
- **Query**: Check if revenue queries exist
- **API**: `/api/v2/admin/revenue` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 7.6: Fraud Page
- **Query**: Check if fraud queries exist
- **API**: `/api/v2/admin/fraud` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 7.7: Audit Page
- **Query**: Check if audit queries exist
- **API**: `/api/v2/admin/audit` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 7.8: Support Page
- **Query**: Check if support queries exist
- **API**: `/api/v2/admin/support` (check if exists)
- **Hook**: `useAdminTickets` (already exists)
- **Update**: Replace mock data with API call

#### Phase 7.9: Agents Page
- **Query**: Check if AI agent queries exist
- **API**: `/api/v2/admin/agents` (check if exists)
- **Hook**: `useAIAgents` (already exists)
- **Update**: Replace mock data with API call

#### Phase 7.10: SSO Page
- **Query**: Check if SSO queries exist
- **API**: `/api/v2/admin/sso` (check if exists)
- **Hook**: `useSSOProviders` (already exists)
- **Update**: Replace mock data with API call

#### Phase 7.11: Features Page
- **Query**: Check if feature flag queries exist
- **API**: `/api/v2/admin/features` (check if exists)
- **Hook**: `useFeatureFlags` (already exists)
- **Update**: Replace mock data with API call

#### Phase 7.12: Platform Page
- **Query**: Check if platform queries exist
- **API**: `/api/v2/admin/platform` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 7.13: Security Page
- **Query**: Check if security queries exist
- **API**: `/api/v2/admin/security` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 7.14: User Detail Page
- **Query**: `GetUserByIdQuery` (already exists)
- **API**: `/api/v2/admin/users/[id]` (check if exists)
- **Hook**: `useAdminUser` (already exists)
- **Update**: Replace mock data with API call

---

## 📋 Phase 8: Partner Persona

### Pages Using Mock Data (5 pages):
1. **`/partner`** - Dashboard (mock data)
2. **`/partner/analytics`** - Analytics (mock data)
3. **`/partner/api-keys`** - API keys (mock data)
4. **`/partner/webhooks`** - Webhooks (mock data)
5. **`/partner/sandbox`** - Sandbox testing (mock data)

### Implementation Plan:

#### Phase 8.1: Dashboard Page
- **Query**: Check if partner dashboard queries exist
- **API**: `/api/v2/partner/dashboard` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 8.2: Analytics Page
- **Query**: Check if partner analytics queries exist
- **API**: `/api/v2/partner/analytics` (check if exists)
- **Hook**: Create if needed
- **Update**: Replace mock data with API call

#### Phase 8.3: API Keys Page
- **Query**: Check if API key queries exist
- **API**: `/api/v2/partner/api-keys` (check if exists)
- **Hook**: `useApiKeys` (already exists)
- **Update**: Replace mock data with API call

#### Phase 8.4: Webhooks Page
- **Query**: Check if webhook queries exist
- **API**: `/api/v2/partner/webhooks` (check if exists)
- **Hook**: `useWebhooks` (already exists)
- **Update**: Replace mock data with API call

#### Phase 8.5: Sandbox Page
- **Query**: Check if sandbox queries exist
- **API**: `/api/v2/partner/sandbox` (check if exists)
- **Hook**: `useSandboxTest` (already exists)
- **Update**: Replace mock data with API call

---

## Summary

### Total Phases Remaining: 4 Personas × Multiple Pages Each

| Persona | Pages with Mock Data | Estimated Phases |
|---------|---------------------|------------------|
| **Sponsor** | 11 pages | 9 phases |
| **University** | 8 pages | 8 phases |
| **Admin** | 14 pages | 14 phases |
| **Partner** | 5 pages | 5 phases |
| **Total** | **38 pages** | **36 phases** |

### Implementation Order Recommendation:

1. **Phase 5: Sponsor** (9 phases) - High priority, similar to student
2. **Phase 6: University** (8 phases) - High priority, core functionality
3. **Phase 7: Admin** (14 phases) - Medium priority, admin tools
4. **Phase 8: Partner** (5 phases) - Lower priority, API-focused

### Common Patterns Across Phases:

1. **Check if API exists** → Use existing or create new
2. **Check if Query exists** → Use existing or create new
3. **Check if Hook exists** → Use existing or create new
4. **Update page** → Replace mock data with API calls
5. **Add loading/error states** → Improve UX

---

## Next Steps

Start with **Phase 5.1: Sponsor Verifications Page** - This will follow the same pattern as Student Verifications (Phase 1) since sponsors also need to view verifications.

