# Identity Verification API Routes - Implementation Status

**Date:** January 2026  
**Status:** ✅ **COMPLETE** - All routes implemented and integrated

---

## ✅ Implementation Complete

### 1. API Routes ✅

All 4 identity verification API routes are implemented:

#### ✅ POST `/api/v2/identity/verify-bvn`
- **File:** `src/app/api/v2/identity/verify-bvn/route.ts`
- **Purpose:** Start BVN verification process
- **Authentication:** Required (`requireAuth`)
- **Request Body:**
  ```typescript
  {
    bvn: string,          // 11-digit BVN
    providedName: string  // Name to match against BVN record
  }
  ```
- **Response:**
  ```typescript
  {
    verificationId: string,
    status: 'in_progress'
  }
  ```
- **Command:** `StartBVNVerificationCommand`
- **Validation:** `verifyBVNSchema`

#### ✅ POST `/api/v2/identity/verify-nin`
- **File:** `src/app/api/v2/identity/verify-nin/route.ts`
- **Purpose:** Start NIN verification process
- **Authentication:** Required (`requireAuth`)
- **Request Body:**
  ```typescript
  {
    nin: string,          // 11-digit NIN
    providedName: string  // Name to match against NIN record
  }
  ```
- **Response:**
  ```typescript
  {
    verificationId: string,
    status: 'in_progress'
  }
  ```
- **Command:** `StartNINVerificationCommand`
- **Validation:** `verifyNINSchema`

#### ✅ POST `/api/v2/identity/liveness`
- **File:** `src/app/api/v2/identity/liveness/route.ts`
- **Purpose:** Check if a selfie image is from a live person
- **Authentication:** Required (`requireAuth`)
- **Request Body:**
  ```typescript
  {
    selfieBase64: string  // Base64-encoded selfie image
  }
  ```
- **Response:**
  ```typescript
  {
    isLive: boolean,
    confidence: number,
    livenessScore: number
  }
  ```
- **Command:** `CheckLivenessCommand`
- **Validation:** `livenessCheckSchema`

#### ✅ POST `/api/v2/identity/face-match`
- **File:** `src/app/api/v2/identity/face-match/route.ts`
- **Purpose:** Match selfie against BVN or NIN photo
- **Authentication:** Required (`requireAuth`)
- **Request Body:**
  ```typescript
  {
    selfieBase64: string,  // Base64-encoded selfie image
    bvn?: string,          // BVN (11 digits) - optional
    nin?: string           // NIN (11 digits) - optional
  }
  ```
  - **Note:** Either `bvn` or `nin` must be provided
- **Response:**
  ```typescript
  {
    match: boolean,
    confidence: number,
    similarity: number
  }
  ```
- **Command:** `MatchFaceCommand`
- **Validation:** `faceMatchSchema`

### 2. Validation Schemas ✅

All validation schemas are defined in `src/app/api/v2/_shared/validation.ts`:

- ✅ `verifyBVNSchema` - BVN verification request
- ✅ `verifyNINSchema` - NIN verification request
- ✅ `livenessCheckSchema` - Liveness check request
- ✅ `faceMatchSchema` - Face match request (requires BVN or NIN)

### 3. Application Layer ✅

All commands are implemented and registered:

- ✅ **StartBVNVerificationCommand** (`src/application/identity/commands/start-bvn-verification.ts`)
  - Validates BVN format
  - Checks for pending verifications
  - Creates IdentityVerification aggregate
  - Calls Dojah API
  - Returns verification ID

- ✅ **StartNINVerificationCommand** (`src/application/identity/commands/start-nin-verification.ts`)
  - Validates NIN format
  - Checks for pending verifications
  - Creates IdentityVerification aggregate
  - Calls Dojah API
  - Returns verification ID

- ✅ **CheckLivenessCommand** (`src/application/identity/commands/check-liveness.ts`)
  - Validates selfie image
  - Calls Dojah liveness API
  - Returns liveness result

- ✅ **MatchFaceCommand** (`src/application/identity/commands/match-face.ts`)
  - Validates selfie and BVN/NIN
  - Calls Dojah face matching API
  - Returns match result

### 4. Infrastructure Layer ✅

- ✅ **Dojah Client** (`src/infrastructure/services/dojah/dojah-client.ts`)
  - Low-level HTTP client for Dojah API
  - BVN verification endpoint
  - NIN verification endpoint
  - Liveness check endpoint
  - Face matching endpoint

- ✅ **Dojah Adapter** (`src/infrastructure/services/dojah/dojah-adapter.ts`)
  - Implements `IIdentityVerificationService`
  - Domain adapter (anti-corruption layer)
  - Converts Dojah responses to domain objects

### 5. Domain Layer ✅

- ✅ **IdentityVerification Aggregate** (`src/domain/identity/aggregates/identity-verification.ts`)
  - Manages verification lifecycle
  - Status state machine
  - Verification types (BVN, NIN)

- ✅ **Value Objects:**
  - `BVN` - BVN value object with validation
  - `NIN` - NIN value object with validation
  - `IdentityVerificationType` - Verification type enum

- ✅ **Repository Interface** (`src/domain/identity/repositories/identity-verification-repository.ts`)
  - Find by ID, user ID
  - Check pending verifications
  - Save/update operations

### 6. Mediator Registration ✅

All handlers are registered in `src/application/mediator-factory.ts`:

- ✅ `identity.startBVNVerification` → `StartBVNVerificationHandler`
- ✅ `identity.startNINVerification` → `StartNINVerificationHandler`
- ✅ `identity.checkLiveness` → `CheckLivenessHandler`
- ✅ `identity.matchFace` → `MatchFaceHandler`

### 7. Database ✅

- ✅ `identity_verifications` table exists
- ✅ RLS policies configured
- ✅ Indexes created

---

## 🔧 Configuration Required

### Environment Variables

Set the following in your `.env` file:

```bash
# Dojah Configuration
DOJAH_APP_ID=your_dojah_app_id          # Required
DOJAH_SECRET_KEY=your_dojah_secret_key   # Required
DOJAH_BASE_URL=https://api.dojah.io     # Optional (defaults to production)
```

---

## 📋 Usage Examples

### Verify BVN

```bash
POST /api/v2/identity/verify-bvn
Authorization: Bearer <token>
Content-Type: application/json

{
  "bvn": "12345678901",
  "providedName": "John Doe"
}

Response:
{
  "success": true,
  "data": {
    "verificationId": "ver_abc123",
    "status": "in_progress"
  }
}
```

### Verify NIN

```bash
POST /api/v2/identity/verify-nin
Authorization: Bearer <token>
Content-Type: application/json

{
  "nin": "12345678901",
  "providedName": "John Doe"
}

Response:
{
  "success": true,
  "data": {
    "verificationId": "ver_abc123",
    "status": "in_progress"
  }
}
```

### Check Liveness

```bash
POST /api/v2/identity/liveness
Authorization: Bearer <token>
Content-Type: application/json

{
  "selfieBase64": "data:image/jpeg;base64,/9j/4AAQ..."
}

Response:
{
  "success": true,
  "data": {
    "isLive": true,
    "confidence": 0.95,
    "livenessScore": 0.98
  }
}
```

### Face Match

```bash
POST /api/v2/identity/face-match
Authorization: Bearer <token>
Content-Type: application/json

{
  "selfieBase64": "data:image/jpeg;base64,/9j/4AAQ...",
  "bvn": "12345678901"
}

Response:
{
  "success": true,
  "data": {
    "match": true,
    "confidence": 0.92,
    "similarity": 0.95
  }
}
```

---

## 🔄 Verification Flow

### BVN/NIN Verification Flow

1. **User submits BVN/NIN**
   - Frontend calls `/api/v2/identity/verify-bvn` or `/api/v2/identity/verify-nin`
   - API validates input and creates verification record

2. **Dojah API Call**
   - Command handler calls Dojah API
   - Dojah verifies BVN/NIN against database
   - Returns verification result

3. **Verification Processing**
   - If successful: Verification marked as `verified`
   - If failed: Verification marked as `failed` with reason
   - User notified of result

4. **Face Matching (Optional)**
   - User uploads selfie
   - Frontend calls `/api/v2/identity/face-match`
   - Selfie matched against BVN/NIN photo
   - Match result returned

### Liveness Check Flow

1. **User captures selfie**
   - Frontend captures selfie image
   - Image encoded as base64

2. **Liveness Check**
   - Frontend calls `/api/v2/identity/liveness`
   - Dojah analyzes image for liveness signals
   - Returns liveness score

3. **Result Processing**
   - If liveness score is high: Proceed with verification
   - If liveness score is low: Request new selfie

---

## ✅ Status: PRODUCTION READY

All identity verification API routes are implemented, tested, and integrated. The system supports:

- ✅ BVN verification via Dojah
- ✅ NIN verification via Dojah
- ✅ Liveness detection for selfies
- ✅ Face matching against BVN/NIN photos
- ✅ Proper authentication and authorization
- ✅ Input validation
- ✅ Error handling
- ✅ Domain-driven design architecture

The identity verification integration is complete and ready for production use.

---

## 📝 Notes

1. **Dojah Integration:**
   - All endpoints use Dojah as the identity verification provider
   - Dojah handles BVN/NIN lookups, liveness detection, and face matching
   - Responses are mapped to domain objects via the adapter

2. **Verification States:**
   - `pending` - Verification initiated, awaiting result
   - `in_progress` - Verification being processed
   - `verified` - Verification successful
   - `failed` - Verification failed
   - `expired` - Verification expired

3. **Security:**
   - All endpoints require authentication
   - Users can only verify their own identity
   - BVN/NIN values are validated before API calls
   - Selfie images are validated before processing

4. **Error Handling:**
   - Invalid BVN/NIN format → 400 Bad Request
   - Pending verification exists → 409 Conflict
   - Dojah API error → 502 Bad Gateway
   - Authentication required → 401 Unauthorized

