# Interface Layer Implementation Plan - Doculet V2 Sprint 1

## Overview

Implementing the Interface layer (UI components, pages, API routes) for authentication, settings, onboarding, and notifications.

**Scope:** Only `src/interface/`, `src/app/(auth)/`, `src/app/(dashboard)/*/settings/`, `src/app/(dashboard)/onboarding/`, and `src/app/api/v2/{auth,settings,notifications}/`

---

## User Requirements Summary

### Design & UX
| Requirement | Choice |
|-------------|--------|
| Design Style | Professional & Corporate |
| Auth Methods | Email/password, Google OAuth, Magic Link, TOTP |
| Onboarding | Skippable with persistent reminder widget |
| Notifications | In-app + Email (Supabase Realtime) |
| Dark Mode | Yes, with Light/Dark/System options |
| Toast Behavior | Auto-dismiss 5s, stack up to 3 |

### Technical Stack
| Requirement | Choice |
|-------------|--------|
| Form Validation | React Hook Form + Zod (on blur + submit) |
| Data Fetching | React Query (TanStack Query) |
| UI Primitives | Radix UI for complex components |
| Image Upload | Supabase Storage |
| Email Service | Resend with React Email |
| 2FA/TOTP | Supabase MFA |
| QR Code | Server-side with `qrcode` library |
| KYC | Mock implementation |

### Security
| Requirement | Choice |
|-------------|--------|
| Account Lockout | After 5 failed attempts (15 min lock) |
| Email Verification | Required for dashboard access |
| Session Duration | 24h normal, 30 days with "remember me" |
| Multi-device | Limit to 3 devices (notify on new login) |
| Password Policy | 8+ chars, upper, lower, number, special char |
| Error Messages | Generic for auth, specific elsewhere |
| Backup Codes | 10 codes, one-time use |

### Access Control
| Role | Access |
|------|--------|
| Student | Self-registration |
| Sponsor | Self-registration |
| University | Self-registration with verification |
| Admin | Invite-only |

### Data Management
| Feature | Behavior |
|---------|----------|
| Onboarding Progress | Persist to database immediately |
| Settings Updates | Optimistic with rollback on error |
| Data Export | 30-day cooldown between requests |
| Account Deletion | 30-day grace period, email reminders at 7/3/1 days |
| Notification Pagination | Traditional pages with numbers |

---

## Implementation Phases

### Phase 1: Foundation & Dependencies

**Install packages:**
```bash
npm install react-hook-form @hookform/resolvers @tanstack/react-query
npm install @radix-ui/react-switch @radix-ui/react-dropdown-menu @radix-ui/react-tabs @radix-ui/react-progress
npm install qrcode resend @react-email/components
```

**Files to create:**
1. `src/interface/components/auth/types.ts` - Auth type definitions
2. `src/interface/components/auth/schemas.ts` - Zod validation schemas
3. `src/interface/components/auth/utils.ts` - Error mapping, password strength
4. `src/interface/validation/settings-schemas.ts` - Settings form schemas
5. `src/interface/validation/onboarding-schemas.ts` - Onboarding form schemas
6. `src/lib/react-query/provider.tsx` - React Query provider
7. `src/lib/react-query/hooks.ts` - Query hooks

---

### Phase 2: Auth UI Components

**Directory:** `src/interface/components/auth/`

| File | Description | Priority |
|------|-------------|----------|
| `AuthCard.tsx` | Container card for auth forms | P0 |
| `AuthHeader.tsx` | Logo + title component | P0 |
| `LoginForm.tsx` | Email/password with remember me | P0 |
| `SignupForm.tsx` | Registration with role selection | P0 |
| `GoogleSignInButton.tsx` | Google OAuth button | P0 |
| `SocialDivider.tsx` | "or continue with" divider | P0 |
| `PasswordStrengthMeter.tsx` | Real-time password strength | P0 |
| `ForgotPasswordForm.tsx` | Password reset request | P1 |
| `ResetPasswordForm.tsx` | New password entry | P1 |
| `MagicLinkForm.tsx` | Magic link request | P1 |
| `MagicLinkVerify.tsx` | Token verification UI | P1 |
| `TotpSetupModal.tsx` | QR code + backup codes display | P1 |
| `TotpVerifyForm.tsx` | 6-digit code input | P1 |
| `SessionsTable.tsx` | Active sessions list with revoke | P2 |
| `index.ts` | Barrel exports | P0 |

**Key patterns:**
- Use React Hook Form with zodResolver
- Validate on blur and submit
- Loading states with Button `loading` prop
- Generic auth error messages

---

### Phase 3: Auth Pages

**Directory:** `src/app/(auth)/`

| File | Description |
|------|-------------|
| `layout.tsx` | Split-screen auth layout (form left, branding right) |
| `login/page.tsx` | Login page with metadata |
| `signup/page.tsx` | Signup page with role tabs |
| `forgot-password/page.tsx` | Password reset request page |
| `reset-password/page.tsx` | New password page (token from URL) |
| `verify-email/page.tsx` | Email verification landing |
| `magic-link/page.tsx` | Magic link verification landing |

**Layout design:**
- Mobile: Full-width form
- Desktop: 50/50 split with brand gradient right panel
- Redirect authenticated users to dashboard

---

### Phase 4: Auth API Routes

**Directory:** `src/app/api/v2/auth/`

| Route | Method | Description |
|-------|--------|-------------|
| `/login` | POST | Email/password auth, check MFA |
| `/register` | POST | Create account (student/sponsor/university) |
| `/logout` | POST | Sign out, revoke session |
| `/magic-link/request` | POST | Send magic link email |
| `/magic-link/verify` | POST | Verify magic link token |
| `/password/forgot` | POST | Send password reset email |
| `/password/reset` | POST | Reset password with token |
| `/password/change` | POST | Change password (authenticated) |
| `/totp/setup` | POST | Generate TOTP secret + QR | ✅ |
| `/totp/verify` | POST | Verify code and enable 2FA | ✅ |
| `/totp/disable` | POST | Disable 2FA | ✅ |
| `/sessions` | GET | List all sessions | ✅ |
| `/sessions` | DELETE | Revoke all other sessions | ✅ |
| `/sessions/[id]` | DELETE | Revoke specific session | ✅ |
| `/google` | GET | Get Google OAuth URL | ✅ |
| `/google/callback` | GET | Handle OAuth callback | ✅ |

**Security implementations:**
- Lockout after 5 failed attempts (15 min)
- Max 3 devices, notify on new login
- Rate limiting on all auth endpoints

---

### Phase 5: Settings Components

**Directory:** `src/interface/components/settings/`

| File | Description |
|------|-------------|
| `SettingsLayout.tsx` | Settings page with sidebar nav |
| `SettingsNav.tsx` | Left sidebar navigation |
| `ProfileForm.tsx` | Name, avatar, contact info |
| `AvatarUpload.tsx` | Image upload with crop (Supabase Storage) |
| `SecuritySettings.tsx` | Password, 2FA, sessions |
| `PasswordChangeForm.tsx` | Change password form |
| `SessionCard.tsx` | Single session display |
| `NotificationSettings.tsx` | Channel preferences with switches |
| `PrivacySettings.tsx` | Visibility controls |
| `AppearanceSettings.tsx` | Theme (light/dark/system), language |
| `DeleteAccountModal.tsx` | Deletion confirmation |
| `DataExportButton.tsx` | Export request button |
| `index.ts` | Barrel exports |

**Key patterns:**
- Optimistic updates with React Query mutations
- Rollback on error with toast notification
- Radix UI Switch for toggles

---

### Phase 6: Onboarding Components

**Directory:** `src/interface/components/onboarding/`

| File | Description |
|------|-------------|
| `OnboardingProvider.tsx` | Context for wizard state |
| `OnboardingWizard.tsx` | Main wizard container |
| `OnboardingProgress.tsx` | Step progress bar |
| `steps/ProfileStep.tsx` | Basic profile info |
| `steps/KYCBVNStep.tsx` | BVN verification (mock) |
| `steps/KYCNINStep.tsx` | NIN verification (mock) |
| `steps/FirstDocumentStep.tsx` | Upload first document |
| `steps/CompanyInfoStep.tsx` | Sponsor company details |
| `steps/InstitutionInfoStep.tsx` | University details |
| `steps/CompletionStep.tsx` | Success screen |
| `OnboardingChecklist.tsx` | Persistent dashboard widget |
| `SkipOnboardingModal.tsx` | Skip confirmation |
| `index.ts` | Barrel exports |

**Steps by role:**
- **Student:** profile → kyc_bvn → kyc_nin → first_document → complete
- **Sponsor:** profile → company_info → kyc_bvn → complete
- **University:** profile → institution_info → complete

**Checklist widget placement:** Floating bottom-right, collapsible

---

### Phase 7: Notification Components

**Directory:** `src/interface/components/notifications/`

| File | Description |
|------|-------------|
| `NotificationProvider.tsx` | Real-time subscription context |
| `NotificationBell.tsx` | Bell icon for TopBar with badge |
| `NotificationCenter.tsx` | Dropdown panel |
| `NotificationItem.tsx` | Single notification row |
| `NotificationList.tsx` | Paginated list |
| `NotificationFilters.tsx` | Filter by type/read status |
| `NotificationEmpty.tsx` | Empty state |
| `Toast.tsx` | Toast component (5s auto-dismiss) |
| `ToastProvider.tsx` | Toast context for global access |
| `index.ts` | Barrel exports |

**Real-time pattern:**
```typescript
supabase.channel('notifications')
  .on('postgres_changes', { event: 'INSERT', table: 'notifications' }, handler)
  .subscribe()
```

---

### Phase 8: Settings Pages

**Directory:** `src/app/(dashboard)/[role]/settings/`

Create for each role (student, sponsor, university, admin):
- `layout.tsx` - SettingsLayout wrapper
- `page.tsx` - Redirect to /profile
- `profile/page.tsx`
- `security/page.tsx`
- `notifications/page.tsx`
- `appearance/page.tsx`
- `privacy/page.tsx`

**Role-specific pages:**
- Sponsor: `billing/page.tsx`
- University: `api/page.tsx`

---

### Phase 9: Settings & Notifications API Routes

**Settings Routes:** `src/app/api/v2/settings/`

| Route | Methods | Description |
|-------|---------|-------------|
| `/profile` | GET, PUT | Profile settings |
| `/notifications` | GET, PUT | Notification preferences |
| `/privacy` | GET, PUT | Privacy settings |
| `/appearance` | GET, PUT | Theme/language settings |
| `/onboarding/status` | GET | Get onboarding progress |
| `/onboarding/complete-step` | POST | Mark step complete |
| `/onboarding/skip` | POST | Skip remaining onboarding |
| `/account/export` | POST | Request data export (30-day cooldown) |
| `/account/delete` | POST | Schedule deletion (30-day grace) |

**Notifications Routes:** `src/app/api/v2/notifications/`

| Route | Methods | Description |
|-------|---------|-------------|
| `/` | GET | List notifications (paginated) |
| `/` | POST | Mark all as read |
| `/unread-count` | GET | Get unread count |
| `/[id]` | GET, DELETE | Get/delete notification |
| `/[id]/read` | POST | Mark as read |
| `/preferences` | GET, PUT | Notification preferences |

---

## Critical Files to Reference

| Purpose | File Path |
|---------|-----------|
| UI Button | `src/interface/components/ui/Button.tsx` |
| UI Input | `src/interface/components/ui/Input.tsx` |
| UI Modal | `src/interface/components/ui/Modal.tsx` |
| UI Card | `src/interface/components/ui/Card.tsx` |
| UI Types | `src/interface/components/ui/types.ts` |
| API Response | `src/app/api/v2/_shared/response.ts` |
| API Auth | `src/app/api/v2/_shared/auth.ts` |
| API Validation | `src/app/api/v2/_shared/validation.ts` |
| Supabase Auth | `src/infrastructure/auth/supabase-auth-service.ts` |
| TOTP Service | `src/infrastructure/auth/totp-service.ts` |
| Session Repo | `src/infrastructure/auth/session-repository.ts` |
| Dashboard Layout | `src/interface/components/layout/DashboardLayout.tsx` |
| Supabase Client | `src/lib/supabase/server.ts` |

---

## Database Tables Needed

```sql
-- totp_secrets (MFA secrets)
-- totp_pending (temporary during setup)
-- notification_preferences
-- privacy_settings
-- appearance_settings
-- data_export_requests
-- account_deletion_requests
```

---

## Implementation Order

1. **Phase 1:** Foundation (schemas, types, providers)
2. **Phase 2:** Auth components (LoginForm, SignupForm, etc.)
3. **Phase 3:** Auth pages (layout, login, signup, etc.)
4. **Phase 4:** Auth API routes
5. **Phase 5:** Settings components
6. **Phase 6:** Onboarding components
7. **Phase 7:** Notification components
8. **Phase 8:** Settings pages for all roles
9. **Phase 9:** Settings & Notifications API routes
10. **Phase 10:** Integration (TopBar bell, Dashboard checklist)

---

## Tools & Skills to Use

- **frontend-design skill** - For creating professional UI components
- **code-reviewer agent** - After each major component is complete
- **code-architect agent** - For complex component design decisions

---

## Validation Checklist

- [ ] `npx tsc --noEmit` passes
- [ ] All pages have metadata
- [ ] All forms validate on blur + submit
- [ ] All API routes use proper response format
- [ ] All protected routes check auth
- [ ] All components use existing UI primitives
- [ ] Responsive design (mobile-first)
- [ ] Dark mode support
- [ ] Accessibility (ARIA, keyboard nav)
