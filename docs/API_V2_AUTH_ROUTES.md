# API V2 Auth Routes Documentation

> **Base URL**: `/api/v2/auth`  
> **Architecture**: Clean Architecture with DDD + CQRS  
> **Last Updated**: January 2026

---

## Overview

Authentication API routes for user authentication, session management, and security features. All routes follow the CQRS pattern using the mediator to execute commands and queries from the application layer.

---

## Authentication

Most routes require authentication via `requireAuth()` middleware. Routes that don't require auth are explicitly marked.

---

## Routes

### Authentication

#### POST `/api/v2/auth/login`

Email/password login with optional TOTP verification.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "deviceFingerprint": "optional-device-id",
  "totpCode": "123456" // Optional, required if 2FA enabled
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "role": "student",
      "emailVerified": true
    },
    "session": {
      "accessToken": "token",
      "refreshToken": "refresh-token",
      "expiresAt": 1234567890,
      "expiresIn": 3600
    }
  }
}
```

**Response (TOTP Required):**
```json
{
  "success": true,
  "data": {
    "requiresTOTP": true,
    "sessionToken": "pending-token",
    "message": "Two-factor authentication code required"
  }
}
```

**Error Codes:**
- `INVALID_CREDENTIALS` (401)
- `EMAIL_NOT_VERIFIED` (403)
- `TOO_MANY_ATTEMPTS` (429)
- `TOTP_REQUIRED` (401)

---

#### POST `/api/v2/auth/register`

Create a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "role": "student" // "student" | "sponsor" | "university"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "role": "student"
    },
    "message": "Account created successfully. Please verify your email."
  }
}
```

**Error Codes:**
- `EMAIL_EXISTS` (409)
- `VALIDATION_ERROR` (400)
- `WEAK_PASSWORD` (400)

---

#### POST `/api/v2/auth/logout`

Sign out the current user and revoke session.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "sessionId": "session-id",
    "message": "Successfully logged out"
  }
}
```

---

### Password Management

#### POST `/api/v2/auth/password-reset`

Request a password reset email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "If an account with this email exists, a password reset link has been sent.",
    "expiresInMinutes": 60
  }
}
```

**Note:** Always returns success to prevent email enumeration.

---

#### POST `/api/v2/auth/password-reset/confirm`

Reset password with token from email.

**Request Body:**
```json
{
  "password": "NewSecurePass123!",
  "confirmPassword": "NewSecurePass123!"
}
```

**Authentication:** Required (via reset link session)

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Password has been reset successfully. You can now log in with your new password."
  }
}
```

**Error Codes:**
- `SESSION_EXPIRED` (401)
- `VALIDATION_ERROR` (400)
- `SAME_PASSWORD` (400)

---

### Magic Link

#### POST `/api/v2/auth/magic-link`

Request a passwordless login magic link.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "If an account with this email exists, a magic link has been sent.",
    "expiresInMinutes": 15
  }
}
```

---

#### GET `/api/v2/auth/magic-link/verify`

Verify magic link token and establish session.

**Query Parameters:**
- `token` (required) - Magic link token
- `type` (optional) - Token type: `magiclink` | `recovery` | `signup` | `invite`

**Response:** Redirects to dashboard on success, or error page on failure.

**Error Codes:**
- `MAGIC_LINK_EXPIRED` (410)
- `INVALID_MAGIC_LINK` (400)
- `VERIFICATION_FAILED` (400)

---

### Two-Factor Authentication (TOTP)

#### POST `/api/v2/auth/totp/setup`

Generate TOTP secret and QR code for 2FA setup.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "secret": "JBSWY3DPEHPK3PXP",
    "totpUri": "otpauth://totp/Doculet:user@example.com?secret=...",
    "qrCodeDataUrl": "data:image/png;base64,...",
    "backupCodes": ["CODE1", "CODE2", ...],
    "issuer": "Doculet",
    "accountName": "user@example.com"
  }
}
```

**Error Codes:**
- `CONFLICT` (409) - TOTP already enabled
- `NOT_FOUND` (404) - User not found

---

#### POST `/api/v2/auth/totp/verify`

Verify TOTP code during setup or login.

**Request Body:**
```json
{
  "code": "123456",
  "pendingSessionToken": "token", // Required for login verification
  "isSetupVerification": false // true for setup, false for login
}
```

**Authentication:** Required for setup verification

**Response (Setup):**
```json
{
  "success": true,
  "data": {
    "session": { ... },
    "accessToken": "token",
    "user": { ... }
  }
}
```

**Error Codes:**
- `APP_VALIDATION_ERROR` (400) - Invalid code format
- `APP_UNAUTHORIZED` (401) - Invalid TOTP code
- `TOTP_NOT_ENABLED` (400)

---

#### POST `/api/v2/auth/totp/disable`

Disable two-factor authentication.

**Authentication:** Required

**Request Body:**
```json
{
  "password": "CurrentPassword123!"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Two-factor authentication has been disabled"
  }
}
```

**Error Codes:**
- `APP_UNAUTHORIZED` (401) - Invalid password
- `TOTP_NOT_ENABLED` (400)

---

### Session Management

#### GET `/api/v2/auth/sessions`

Get all active sessions for the authenticated user.

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "session-id",
      "userId": "user-id",
      "status": "active",
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "deviceFingerprint": "fingerprint-hash",
      "createdAt": "2026-01-01T00:00:00Z",
      "expiresAt": "2026-01-02T00:00:00Z",
      "lastActivityAt": "2026-01-01T12:00:00Z",
      "isCurrentSession": true
    }
  ]
}
```

---

#### DELETE `/api/v2/auth/sessions`

Revoke all other sessions (excluding current session).

**Authentication:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "sessionsRevoked": 3,
    "message": "Successfully revoked 3 session(s)"
  }
}
```

---

#### DELETE `/api/v2/auth/sessions/[id]`

Revoke a specific session by ID.

**Authentication:** Required

**Path Parameters:**
- `id` - Session ID to revoke

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "sessionId": "session-id",
    "message": "Successfully logged out"
  }
}
```

**Error Codes:**
- `APP_UNAUTHORIZED` (401) - Session doesn't belong to user
- `PERSISTENCE_ERROR` (500) - Failed to revoke session

---

### Google OAuth

#### GET `/api/v2/auth/google`

Initiate Google OAuth sign-in flow.

**Query Parameters:**
- `redirect_to` (optional) - URL to redirect after successful login

**Response:** Redirects to Google OAuth consent page.

**Error Handling:** Redirects to `/auth/login?error=oauth_failed` on error.

---

#### GET `/api/v2/auth/google/callback`

Handle Google OAuth callback.

**Query Parameters:**
- `code` (required) - OAuth authorization code
- `error` (optional) - OAuth error
- `redirect_to` (optional) - URL to redirect after successful login

**Response:** Redirects to appropriate dashboard based on user role.

**Error Handling:** Redirects to `/auth/login?error=oauth_*` on various errors.

---

## Error Response Format

All errors follow this format:

```json
{
  "success": false,
  "error": "Human-readable error message",
  "code": "ERROR_CODE",
  "details": {
    // Optional additional error details
  }
}
```

## Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Authentication required |
| `INVALID_CREDENTIALS` | 401 | Invalid email or password |
| `FORBIDDEN` | 403 | Access denied |
| `EMAIL_NOT_VERIFIED` | 403 | Email verification required |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource conflict (e.g., email exists) |
| `TOO_MANY_ATTEMPTS` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Server error |

---

## Implementation Details

### Architecture

All routes follow Clean Architecture principles:

1. **Interface Layer** (`src/app/api/v2/auth/`)
   - HTTP request/response handling
   - Input validation (Zod schemas)
   - Error mapping to HTTP responses

2. **Application Layer** (`src/application/auth/`)
   - Commands (write operations)
   - Queries (read operations)
   - DTOs (data transfer objects)

3. **Domain Layer** (`src/domain/auth/`)
   - Business logic
   - Domain events
   - Value objects

4. **Infrastructure Layer** (`src/infrastructure/auth/`)
   - Repository implementations
   - External service adapters (Supabase, TOTP)

### CQRS Pattern

All routes use the mediator pattern:

```typescript
const mediator = await getMediator()
const command = new SomeCommand(...)
const result = await mediator.send(command)

if (Result.isErr(result)) {
  return handleError(result.error)
}

return successResponse(result.value)
```

### Authentication Middleware

Use `requireAuth()` for protected routes:

```typescript
const user = await requireAuth(req)
// user.id, user.email, user.role available
```

---

## Testing

Component tests are available in:
- `src/interface/components/auth/__tests__/`

API route tests (optional) can be added in:
- `src/app/api/v2/auth/**/__tests__/`

---

## Security Considerations

1. **Rate Limiting**: All auth endpoints should have rate limiting
2. **Account Lockout**: After 5 failed login attempts (15 min lock)
3. **Session Management**: 24-hour expiry, max 3 devices
4. **Password Policy**: 8+ chars, uppercase, lowercase, number, special char
5. **Email Enumeration**: Generic error messages for auth endpoints
6. **TOTP**: 6-digit codes, 30-second window, 10 backup codes

---

## Related Documentation

- [Parallel Auth Components Development Plan](./prompts/PARALLEL_AUTH_COMPONENTS.md)
- [DDD Implementation Plan](./DDD-IMPLEMENTATION-PLAN.md)
- [Interface Layer Plan](./INTERFACE_LAYER_PLAN.md)

