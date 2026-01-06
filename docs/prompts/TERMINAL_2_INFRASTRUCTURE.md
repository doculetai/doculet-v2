# Terminal 2: Infrastructure Layer Prompt

Copy and paste this entire prompt into Claude Code in Terminal 2.

---

## PROMPT START

You are implementing the **Infrastructure layer** for Doculet V2 Sprint 1 as part of a parallel development effort with 2 other agents.

### Your Scope (ONLY touch these directories):
```
src/infrastructure/auth/           # NEW - Auth services
src/infrastructure/notifications/  # NEW - Notification channels
src/infrastructure/security/       # NEW - Security services
src/infrastructure/cache/          # NEW - Caching layer
src/infrastructure/persistence/supabase/  # ENHANCE - New repositories
src/lib/supabase/                  # ENHANCE - Auth utilities
```

### DO NOT TOUCH (Other agents handle these):
- `src/domain/*` (Terminal 1)
- `src/application/*` (Terminal 1)
- `src/interface/*` (Terminal 3)
- `src/app/*` (Terminal 3)

---

## Implementation Tasks

### Task 1: Auth Infrastructure

Create `src/infrastructure/auth/` with:

```
src/infrastructure/auth/
├── index.ts
├── supabase-auth-service.ts     # Supabase Auth wrapper
├── google-oauth-provider.ts     # Google OAuth integration
├── magic-link-service.ts        # Magic link generation/validation
├── totp-service.ts              # TOTP using otpauth library
├── device-fingerprint-service.ts # Device fingerprint generation
├── password-hasher.ts           # Argon2 password hashing
└── session-repository.ts        # ISessionRepository implementation
```

**supabase-auth-service.ts:**
```typescript
// Wraps Supabase Auth for our domain
export interface IAuthService {
  signInWithEmail(email: string, password: string): Promise<Result<AuthResult, AuthError>>
  signInWithGoogle(): Promise<Result<AuthResult, AuthError>>
  signInWithMagicLink(token: string): Promise<Result<AuthResult, AuthError>>
  signOut(): Promise<Result<void, AuthError>>
  getSession(): Promise<Result<Session | null, AuthError>>
  refreshSession(): Promise<Result<Session, AuthError>>
  resetPassword(email: string): Promise<Result<void, AuthError>>
  updatePassword(newPassword: string): Promise<Result<void, AuthError>>
}
```

**totp-service.ts:**
```typescript
import { TOTP } from 'otpauth'

export interface ITotpService {
  generateSecret(email: string): TotpSecret
  generateQRCodeUri(secret: TotpSecret): string
  verifyToken(secret: string, token: string): boolean
  getBackupCodes(userId: string): Promise<string[]>
  validateBackupCode(userId: string, code: string): Promise<boolean>
}
```

**magic-link-service.ts:**
```typescript
export interface IMagicLinkService {
  generateToken(email: string): Promise<MagicLinkToken>
  validateToken(token: string): Promise<Result<{ email: string; userId: string }, TokenError>>
  revokeToken(token: string): Promise<void>
  cleanupExpiredTokens(): Promise<number>
}
```

**session-repository.ts:**
Implement `ISessionRepository` from domain layer:
- Store sessions in `auth_sessions` table
- Track device info, IP, user agent
- Support listing all sessions for a user
- Support revoking individual or all sessions

---

### Task 2: Notification Infrastructure

Create `src/infrastructure/notifications/` with:

```
src/infrastructure/notifications/
├── index.ts
├── channels/
│   ├── index.ts
│   ├── email-channel.ts         # Resend integration
│   ├── sms-channel.ts           # Termii integration
│   ├── push-channel.ts          # Web Push API
│   └── in-app-channel.ts        # Supabase insert + realtime
├── templates/
│   ├── index.ts
│   ├── email/
│   │   ├── welcome.tsx          # React Email template
│   │   ├── magic-link.tsx
│   │   ├── password-reset.tsx
│   │   ├── document-verified.tsx
│   │   ├── login-alert.tsx
│   │   └── base-layout.tsx      # Shared email layout
│   └── sms/
│       ├── otp.ts
│       └── login-alert.ts
├── notification-dispatcher.ts   # Routes to correct channel
├── notification-repository.ts   # INotificationRepository impl
└── push-subscription-service.ts # Web Push subscription management
```

**email-channel.ts (using Resend):**
```typescript
import { Resend } from 'resend'

export class EmailChannel implements INotificationChannel {
  constructor(private resend: Resend) {}

  async send(notification: Notification): Promise<Result<void, ChannelError>> {
    const template = this.getTemplate(notification.type)
    const html = await renderAsync(template, notification.data)

    const result = await this.resend.emails.send({
      from: 'Doculet <noreply@doculet.com>',
      to: notification.recipientEmail,
      subject: notification.title,
      html,
    })

    return Result.ok(undefined)
  }
}
```

**sms-channel.ts (using Termii):**
```typescript
export class SmsChannel implements INotificationChannel {
  private readonly baseUrl = 'https://api.ng.termii.com/api'

  async send(notification: Notification): Promise<Result<void, ChannelError>> {
    const message = this.formatMessage(notification)

    const response = await fetch(`${this.baseUrl}/sms/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: process.env.TERMII_API_KEY,
        to: notification.recipientPhone,
        from: 'Doculet',
        sms: message,
        type: 'plain',
        channel: 'generic',
      }),
    })

    return Result.ok(undefined)
  }
}
```

**in-app-channel.ts:**
```typescript
export class InAppChannel implements INotificationChannel {
  constructor(private supabase: SupabaseClient) {}

  async send(notification: Notification): Promise<Result<void, ChannelError>> {
    const { error } = await this.supabase
      .from('notifications')
      .insert({
        user_id: notification.userId,
        type: notification.type.value,
        title: notification.title,
        body: notification.body,
        data: notification.data,
        priority: notification.priority.value,
        status: 'delivered',
        created_at: new Date().toISOString(),
      })

    if (error) {
      return Result.fail(new ChannelError('Failed to save notification'))
    }

    return Result.ok(undefined)
  }
}
```

**notification-dispatcher.ts:**
```typescript
export class NotificationDispatcher {
  constructor(
    private emailChannel: EmailChannel,
    private smsChannel: SmsChannel,
    private pushChannel: PushChannel,
    private inAppChannel: InAppChannel,
    private userPreferences: IUserPreferencesRepository,
  ) {}

  async dispatch(notification: Notification): Promise<Result<void, DispatchError>> {
    const prefs = await this.userPreferences.getForUser(notification.userId)
    const channels = this.determineChannels(notification, prefs)

    const results = await Promise.allSettled(
      channels.map(channel => channel.send(notification))
    )

    // Log results, handle failures
    return Result.ok(undefined)
  }
}
```

---

### Task 3: Security Infrastructure

Create `src/infrastructure/security/` with:

```
src/infrastructure/security/
├── index.ts
├── rate-limiter.ts              # Vercel KV rate limiting
├── csrf-protection.ts           # CSRF token generation/validation
├── device-fingerprint.ts        # Client-side fingerprint generation
├── suspicious-activity.ts       # Detect anomalous behavior
├── ip-service.ts                # IP geolocation, VPN detection
└── security-headers.ts          # CSP, HSTS, etc. for middleware
```

**rate-limiter.ts:**
```typescript
import { kv } from '@vercel/kv'

export interface RateLimitConfig {
  windowMs: number      // Time window in ms
  maxRequests: number   // Max requests per window
  keyPrefix: string     // Redis key prefix
}

export class RateLimiter {
  async check(identifier: string, config: RateLimitConfig): Promise<RateLimitResult> {
    const key = `${config.keyPrefix}:${identifier}`
    const now = Date.now()
    const windowStart = now - config.windowMs

    // Use sorted set for sliding window
    await kv.zremrangebyscore(key, 0, windowStart)
    const count = await kv.zcard(key)

    if (count >= config.maxRequests) {
      const oldestTimestamp = await kv.zrange(key, 0, 0, { withScores: true })
      const retryAfter = oldestTimestamp[0]?.score + config.windowMs - now

      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.ceil(retryAfter / 1000),
      }
    }

    await kv.zadd(key, { score: now, member: `${now}-${Math.random()}` })
    await kv.expire(key, Math.ceil(config.windowMs / 1000))

    return {
      allowed: true,
      remaining: config.maxRequests - count - 1,
      retryAfter: 0,
    }
  }
}

// Preset configurations
export const RATE_LIMITS = {
  login: { windowMs: 15 * 60 * 1000, maxRequests: 5, keyPrefix: 'rl:login' },
  register: { windowMs: 60 * 60 * 1000, maxRequests: 3, keyPrefix: 'rl:register' },
  passwordReset: { windowMs: 60 * 60 * 1000, maxRequests: 3, keyPrefix: 'rl:pwreset' },
  api: { windowMs: 60 * 1000, maxRequests: 100, keyPrefix: 'rl:api' },
}
```

**suspicious-activity.ts:**
```typescript
export interface SuspiciousActivityDetector {
  checkLogin(params: {
    userId: string
    ip: string
    userAgent: string
    deviceFingerprint: string
  }): Promise<SuspiciousActivityResult>
}

// Detect: new device, new location, multiple failed attempts, impossible travel
```

---

### Task 4: Cache Infrastructure

Create `src/infrastructure/cache/` with:

```
src/infrastructure/cache/
├── index.ts
├── vercel-kv.ts                 # Vercel KV client wrapper
├── cache-keys.ts                # Centralized cache key definitions
├── query-cache.ts               # Query result caching
└── cache-invalidation.ts        # Invalidation strategies
```

**cache-keys.ts:**
```typescript
export const CacheKeys = {
  session: (sessionId: string) => `session:${sessionId}`,
  userSessions: (userId: string) => `user-sessions:${userId}`,
  userPreferences: (userId: string) => `user-prefs:${userId}`,
  rateLimitLogin: (identifier: string) => `rl:login:${identifier}`,
  totpSecret: (userId: string) => `totp:${userId}`,
  magicLink: (token: string) => `magic-link:${token}`,
} as const

export const CacheTTL = {
  session: 24 * 60 * 60,        // 24 hours
  userPreferences: 60 * 60,     // 1 hour
  magicLink: 15 * 60,           // 15 minutes
  totpBackupCodes: 0,           // No expiry
} as const
```

**query-cache.ts:**
```typescript
export class QueryCache {
  constructor(private kv: VercelKV) {}

  async get<T>(key: string): Promise<T | null> {
    return this.kv.get<T>(key)
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    await this.kv.set(key, value, { ex: ttlSeconds })
  }

  async invalidate(pattern: string): Promise<void> {
    const keys = await this.kv.keys(pattern)
    if (keys.length > 0) {
      await this.kv.del(...keys)
    }
  }

  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttlSeconds: number
  ): Promise<T> {
    const cached = await this.get<T>(key)
    if (cached !== null) return cached

    const value = await factory()
    await this.set(key, value, ttlSeconds)
    return value
  }
}
```

---

### Task 5: Database Migrations & Repositories

Create new Supabase migrations in `supabase/migrations/`:

**20260105000001_create_auth_sessions.sql:**
```sql
CREATE TABLE auth_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  device_fingerprint TEXT,
  ip_address INET,
  user_agent TEXT,
  city TEXT,
  country TEXT,
  is_active BOOLEAN DEFAULT true,
  last_activity_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),

  CONSTRAINT valid_expiry CHECK (expires_at > created_at)
);

CREATE INDEX idx_auth_sessions_user_id ON auth_sessions(user_id);
CREATE INDEX idx_auth_sessions_token_hash ON auth_sessions(token_hash);
CREATE INDEX idx_auth_sessions_expires_at ON auth_sessions(expires_at);
```

**20260105000002_create_login_attempts.sql:**
```sql
CREATE TABLE login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  ip_address INET NOT NULL,
  user_agent TEXT,
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_login_attempts_email ON login_attempts(email);
CREATE INDEX idx_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX idx_login_attempts_created ON login_attempts(created_at DESC);
```

**20260105000003_create_totp_secrets.sql:**
```sql
CREATE TABLE totp_secrets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  secret_encrypted TEXT NOT NULL,  -- Encrypted with Supabase Vault
  backup_codes_encrypted TEXT,     -- JSON array, encrypted
  enabled_at TIMESTAMPTZ DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**20260105000004_create_magic_links.sql:**
```sql
CREATE TABLE magic_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_magic_links_token ON magic_links(token_hash);
CREATE INDEX idx_magic_links_email ON magic_links(email);
```

**20260105000005_create_notifications.sql:**
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  channel TEXT NOT NULL,
  priority TEXT DEFAULT 'normal',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB,
  status TEXT DEFAULT 'pending',
  scheduled_for TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  failure_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_unread ON notifications(user_id, read_at) WHERE read_at IS NULL;

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
```

**20260105000006_create_user_settings.sql:**
```sql
CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,

  -- Notification preferences (JSONB for flexibility)
  notification_preferences JSONB DEFAULT '{
    "email": {"enabled": true, "digest": "instant"},
    "sms": {"enabled": false},
    "push": {"enabled": true},
    "in_app": {"enabled": true}
  }'::jsonb,

  -- Privacy settings
  privacy_settings JSONB DEFAULT '{
    "profile_visible": true,
    "show_in_search": true,
    "allow_sponsor_contact": true
  }'::jsonb,

  -- Appearance
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  language TEXT DEFAULT 'en',

  -- Onboarding
  onboarding_completed BOOLEAN DEFAULT false,
  onboarding_completed_at TIMESTAMPTZ,
  onboarding_skipped BOOLEAN DEFAULT false,
  completed_onboarding_steps TEXT[] DEFAULT '{}',

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TRIGGER update_user_settings_timestamp
  BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

---

## Implement Repository Classes

Create implementations in `src/infrastructure/persistence/supabase/`:

```
src/infrastructure/persistence/supabase/
├── auth-session-repository.ts
├── login-attempt-repository.ts
├── totp-repository.ts
├── magic-link-repository.ts
├── notification-repository.ts
└── user-settings-repository.ts
```

Each repository:
- Implements the interface from domain layer
- Uses the mapper pattern
- Handles Supabase errors gracefully
- Returns `Result<T, E>` types

---

## Dependencies to Install

```bash
npm install otpauth @vercel/kv resend
npm install -D @types/node
```

---

## Code Quality Requirements

### Reference Existing Patterns
- `src/infrastructure/persistence/supabase/base-repository.ts`
- `src/infrastructure/persistence/supabase/document-repository.ts`
- `src/infrastructure/services/dojah/dojah-client.ts`
- `src/infrastructure/events/event-bus.ts`

### TypeScript Requirements
- Strict mode compliance
- No `any` types
- All functions have explicit return types
- Use dependency injection (constructor injection)

### Error Handling
- Wrap all external calls in try-catch
- Return `Result<T, E>` for all fallible operations
- Log errors with context

### Environment Variables
Add to `.env.example`:
```
# Notifications
RESEND_API_KEY=
TERMII_API_KEY=
VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=

# Caching
KV_REST_API_URL=
KV_REST_API_TOKEN=
```

---

## Validation Checklist

Before completing, verify:
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] All migrations are valid SQL
- [ ] All repositories implement their interfaces correctly
- [ ] All external service calls have error handling
- [ ] All cache keys are defined centrally
- [ ] Rate limiting is applied to sensitive endpoints
- [ ] Secrets are encrypted in database (TOTP, magic links)

---

## Start Implementation

Begin with Task 1 (Auth Infrastructure). Read existing patterns first:
1. Read `src/infrastructure/persistence/supabase/base-repository.ts`
2. Read `src/infrastructure/services/dojah/dojah-client.ts`
3. Read `src/lib/supabase/server.ts`
4. Then implement auth infrastructure following these patterns

Work systematically through all 5 tasks. Create full implementations, no mocks.

## PROMPT END
