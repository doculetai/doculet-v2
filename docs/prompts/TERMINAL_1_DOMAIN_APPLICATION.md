# Terminal 1: Domain & Application Layer Prompt

Copy and paste this entire prompt into Claude Code in Terminal 1.

---

## PROMPT START

You are implementing the **Domain and Application layers** for Doculet V2 Sprint 1 as part of a parallel development effort with 2 other agents.

### Your Scope (ONLY touch these directories):
```
src/domain/auth/           # NEW - Auth bounded context
src/domain/user/           # ENHANCE - Add settings, onboarding
src/domain/notification/   # NEW - Notifications bounded context
src/application/auth/      # NEW - Auth use cases
src/application/user/      # ENHANCE - Add settings commands/queries
```

### DO NOT TOUCH (Other agents handle these):
- `src/infrastructure/*` (Terminal 2)
- `src/interface/*` (Terminal 3)
- `src/app/*` (Terminal 3)
- `src/lib/*` (Terminal 2)

---

## Implementation Tasks

### Task 1: Auth Domain Layer

Create `src/domain/auth/` with:

```
src/domain/auth/
├── index.ts
├── aggregates/
│   └── auth-session.ts
├── value-objects/
│   ├── index.ts
│   ├── password.ts              # Hash validation, strength check
│   ├── magic-link-token.ts      # Token generation, expiry
│   ├── totp-secret.ts           # TOTP secret, URI generation
│   ├── session-token.ts         # Session token value object
│   └── device-fingerprint.ts    # Device identification
├── entities/
│   ├── index.ts
│   ├── login-attempt.ts         # Track login attempts (IP, success/fail)
│   └── trusted-device.ts        # Remembered devices
├── events/
│   └── auth-events.ts           # UserLoggedIn, UserLoggedOut, PasswordChanged, TotpEnabled, etc.
├── errors/
│   └── auth-errors.ts           # InvalidCredentials, SessionExpired, TotpRequired, etc.
├── services/
│   └── auth-domain-service.ts   # validatePassword, checkLoginAttempts, etc.
└── repositories/
    ├── index.ts
    └── session-repository.ts    # Interface only (impl in infra)
```

**Requirements:**
- `AuthSession` aggregate tracks: userId, token, deviceFingerprint, createdAt, expiresAt, lastActivityAt
- Session expires after 24 hours of inactivity
- Password value object validates: min 8 chars, 1 uppercase, 1 lowercase, 1 number
- Magic link tokens expire after 15 minutes
- TOTP uses standard 6-digit codes with 30-second window
- Track last 5 login attempts per user for rate limiting

---

### Task 2: Auth Application Layer

Create `src/application/auth/` with:

```
src/application/auth/
├── index.ts
├── commands/
│   ├── index.ts
│   ├── login.ts                 # Email/password login
│   ├── login-with-magic-link.ts # Magic link login
│   ├── logout.ts                # Logout current session
│   ├── logout-all-sessions.ts   # Logout all user sessions
│   ├── request-password-reset.ts
│   ├── reset-password.ts
│   ├── change-password.ts       # Authenticated password change
│   ├── enable-totp.ts           # Setup TOTP
│   ├── verify-totp.ts           # Verify during login
│   ├── disable-totp.ts          # Remove TOTP
│   └── request-magic-link.ts    # Request magic link email
├── queries/
│   ├── index.ts
│   ├── get-current-session.ts
│   ├── get-active-sessions.ts   # All sessions for user
│   ├── get-totp-status.ts       # Is TOTP enabled?
│   └── get-login-history.ts     # Recent login attempts
├── dto/
│   └── auth-dto.ts              # SessionDTO, LoginResultDTO, TotpSetupDTO
└── handlers/
    └── index.ts                 # Register all handlers with mediator
```

**Command Requirements:**
- `LoginCommand`: Returns `Result<SessionDTO, InvalidCredentials | TotpRequired | AccountLocked>`
- `LoginWithMagicLinkCommand`: Returns `Result<SessionDTO, InvalidToken | TokenExpired>`
- `EnableTotpCommand`: Returns `Result<TotpSetupDTO, AlreadyEnabled>` with QR code URI
- All commands emit domain events
- All commands use repository interfaces (not implementations)

---

### Task 3: User Domain Enhancements

Enhance `src/domain/user/` with:

```
src/domain/user/value-objects/
├── onboarding-status.ts         # Track completed steps
├── notification-preferences.ts  # Per-channel, per-event settings
├── privacy-settings.ts          # Visibility, data retention
└── theme-preference.ts          # light, dark, system

src/domain/user/entities/
└── user-settings.ts             # Settings entity

src/domain/user/events/
├── onboarding-events.ts         # OnboardingStepCompleted, OnboardingCompleted
└── settings-events.ts           # SettingsUpdated, PreferencesChanged
```

**Onboarding Steps (by role):**
```typescript
// Student
['profile', 'kyc_bvn', 'kyc_nin', 'first_document']

// Sponsor
['profile', 'kyc_bvn', 'company_info']

// University
['profile', 'institution_info', 'team_setup']
```

---

### Task 4: User Application Enhancements

Enhance `src/application/user/` with:

```
src/application/user/commands/
├── update-notification-preferences.ts
├── update-privacy-settings.ts
├── update-theme.ts
├── complete-onboarding-step.ts
├── skip-onboarding.ts
├── request-data-export.ts       # GDPR/NDPR compliance
└── request-account-deletion.ts  # Soft delete request

src/application/user/queries/
├── get-user-settings.ts
├── get-notification-preferences.ts
├── get-onboarding-status.ts
└── get-privacy-settings.ts
```

---

### Task 5: Notification Domain Layer

Create `src/domain/notification/` with:

```
src/domain/notification/
├── index.ts
├── aggregates/
│   └── notification.ts          # Notification aggregate
├── value-objects/
│   ├── index.ts
│   ├── notification-channel.ts  # email, in_app, sms, push
│   ├── notification-type.ts     # document_verified, login_alert, etc.
│   ├── notification-status.ts   # pending, sent, delivered, read, failed
│   └── notification-priority.ts # low, normal, high, urgent
├── entities/
│   └── notification-template.ts # Template with placeholders
├── events/
│   └── notification-events.ts   # NotificationSent, NotificationRead
├── errors/
│   └── notification-errors.ts
└── repositories/
    └── notification-repository.ts  # Interface
```

**Notification Aggregate:**
```typescript
interface NotificationProps {
  userId: UserId
  type: NotificationType
  channel: NotificationChannel
  priority: NotificationPriority
  title: string
  body: string
  data?: Record<string, unknown>  // Additional payload
  status: NotificationStatus
  scheduledFor?: Date
  sentAt?: Date
  readAt?: Date
}
```

---

## Code Quality Requirements

### Use Existing Patterns
Reference these existing files for patterns:
- `src/domain/shared/entities/aggregate-root.ts` - Base aggregate
- `src/domain/shared/entities/entity.ts` - Base entity
- `src/domain/shared/types/result.ts` - Result pattern
- `src/domain/shared/value-objects/` - Value object patterns
- `src/domain/shared/events/domain-event.ts` - Event pattern
- `src/domain/user/aggregates/user.ts` - Aggregate example
- `src/application/document/commands/upload-document.ts` - Command pattern

### TypeScript Requirements
- Strict mode compliance
- No `any` types
- All public methods have JSDoc comments
- All functions have explicit return types
- Use `readonly` for immutable properties

### Testing
- Create `*.test.ts` for all aggregates and value objects
- Test all validation rules
- Test all state transitions
- Use Vitest

### Exports
- Every directory needs an `index.ts` barrel export
- Domain layer exports only interfaces for repositories
- Application layer exports commands, queries, DTOs, and handler registration

---

## Validation Checklist

Before completing, verify:
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] All value objects are immutable
- [ ] All aggregates have factory methods (no public constructors)
- [ ] All commands/queries follow CQRS pattern
- [ ] All domain events have proper payload types
- [ ] All repository interfaces are defined (not implementations)
- [ ] All barrel exports are in place

---

## Start Implementation

Begin with Task 1 (Auth Domain Layer). Read the existing domain patterns first:
1. Read `src/domain/shared/entities/aggregate-root.ts`
2. Read `src/domain/shared/value-objects/email.ts`
3. Read `src/domain/user/aggregates/user.ts`
4. Then implement the auth domain following these patterns

Work systematically through all 5 tasks. Do not mock anything - create full implementations.

## PROMPT END
