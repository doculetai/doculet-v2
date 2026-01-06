# Environment Variables Reference

## Overview

This document lists all environment variables used in the application, organized by category.

---

## 🔴 Required Variables

### Supabase (Required)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # For admin operations
```

**Purpose**: Database connection and authentication  
**Location**: `src/lib/env/validation.ts`

---

## 🟡 Optional Integration Variables

### PayStack (Optional)

```bash
PAYSTACK_SECRET_KEY=sk_live_...
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_live_...
PAYSTACK_WEBHOOK_SECRET=your-webhook-secret
```

**Purpose**: Payment processing  
**Location**: `src/lib/env/validation.ts`  
**Warning**: Payment features unavailable if not configured

---

### Mono (Optional)

```bash
MONO_SECRET_KEY=your-mono-secret
MONO_PUBLIC_KEY=your-mono-public-key
MONO_BASE_URL=https://api.withmono.com  # Optional, defaults to production
```

**Purpose**: Banking integration  
**Location**: `src/lib/env/validation.ts`  
**Warning**: Banking features unavailable if not configured

---

### Dojah (Optional)

```bash
DOJAH_APP_ID=your-app-id
DOJAH_SECRET_KEY=your-secret-key
DOJAH_PUBLIC_KEY=your-public-key
DOJAH_BASE_URL=https://api.dojah.io  # Optional, defaults to production
```

**Purpose**: Identity verification (BVN, NIN, liveness)  
**Location**: `src/lib/env/validation.ts`  
**Warning**: Identity verification features unavailable if not configured

---

## 🟢 Event Infrastructure Variables

### Event Store

```bash
USE_EVENT_STORE=true  # Enable event storage (default: true)
```

**Purpose**: Enable/disable event store for audit trail  
**Location**: `src/infrastructure/events/event-dispatcher.ts`  
**Default**: `true` in production, `false` in development

---

### Inngest

```bash
USE_INNGEST=true  # Enable Inngest for async processing (default: true)
INNGEST_EVENT_KEY=your-inngest-event-key  # Required in production
INNGEST_SIGNING_KEY=your-inngest-signing-key  # Required for webhooks
```

**Purpose**: Async event processing and background jobs  
**Location**: `src/infrastructure/events/event-dispatcher.ts`  
**Default**: Enabled by default

---

### Outbox Processing

```bash
CRON_SECRET=your-secret-key  # For protecting cron job endpoints
```

**Purpose**: Authentication for outbox processing cron job  
**Location**: `src/app/api/cron/process-outbox/route.ts`  
**Security**: Required in production to prevent unauthorized access

---

## 📧 Email Configuration

### Resend (Optional)

```bash
RESEND_API_KEY=re_...
FROM_EMAIL=noreply@yourdomain.com
FROM_NAME=Doculet
REPLY_TO=support@yourdomain.com
```

**Purpose**: Email sending via Resend  
**Location**: Email service implementations  
**Warning**: Email features unavailable if not configured

---

## 🔐 Application Configuration

```bash
NODE_ENV=development|production|test
NEXT_PUBLIC_APP_URL=http://localhost:3000  # Your application URL
```

**Purpose**: Application environment and URL  
**Location**: `src/lib/env/validation.ts`  
**Default**: `development` for NODE_ENV, `http://localhost:3000` for APP_URL

---

## 📋 Complete .env.local Template

```bash
# ============================================================================
# Required
# ============================================================================
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# ============================================================================
# Payment Integration (PayStack)
# ============================================================================
PAYSTACK_SECRET_KEY=sk_live_...
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_live_...
PAYSTACK_WEBHOOK_SECRET=your-webhook-secret

# ============================================================================
# Banking Integration (Mono)
# ============================================================================
MONO_SECRET_KEY=your-mono-secret
MONO_PUBLIC_KEY=your-mono-public-key

# ============================================================================
# Identity Verification (Dojah)
# ============================================================================
DOJAH_APP_ID=your-app-id
DOJAH_SECRET_KEY=your-secret-key
DOJAH_PUBLIC_KEY=your-public-key

# ============================================================================
# Event Infrastructure
# ============================================================================
USE_EVENT_STORE=true
USE_INNGEST=true
CRON_SECRET=your-secret-key-for-cron-jobs

# ============================================================================
# Email (Resend)
# ============================================================================
RESEND_API_KEY=re_...
FROM_EMAIL=noreply@yourdomain.com
FROM_NAME=Doculet
REPLY_TO=support@yourdomain.com

# ============================================================================
# Application
# ============================================================================
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 🔍 Validation

Environment variables are validated at application startup via `src/lib/env/validation.ts`.

**Validation Function**: `validateEnvironment()`

**Behavior**:
- ✅ Required variables: Throws error if missing
- ⚠️ Optional variables: Warns if missing (features unavailable)
- ℹ️ Defaults: Uses sensible defaults where applicable

---

## 🚀 Production Checklist

Before deploying to production, ensure:

- [ ] All required variables are set
- [ ] `CRON_SECRET` is set (for outbox processing)
- [ ] `USE_EVENT_STORE=true` (for audit trail)
- [ ] `USE_INNGEST=true` (for async processing)
- [ ] `INNGEST_EVENT_KEY` is set (for Inngest)
- [ ] All integration keys are production keys (not test keys)
- [ ] `NODE_ENV=production`
- [ ] `NEXT_PUBLIC_APP_URL` points to production domain

---

## 📚 Related Documentation

- `P2_ENHANCEMENTS_IMPLEMENTATION.md` - Event infrastructure details
- `src/lib/env/validation.ts` - Validation implementation

---

**Last Updated**: January 2026


