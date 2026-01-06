# Production Verification Guide

This guide provides step-by-step instructions for manually verifying production readiness items that cannot be automatically checked by the verification script.

---

## Table of Contents

1. [External Service Configuration](#external-service-configuration)
2. [Environment Variables](#environment-variables)
3. [Database Setup](#database-setup)
4. [Security Configuration](#security-configuration)
5. [Monitoring Setup](#monitoring-setup)
6. [Performance Testing](#performance-testing)
7. [Documentation](#documentation)

---

## External Service Configuration

### PayStack Setup

#### 1. Create Production Account
- [ ] Sign up at https://paystack.com
- [ ] Complete business verification
- [ ] Activate production account

#### 2. Get API Keys
- [ ] Navigate to Settings → API Keys & Webhooks
- [ ] Copy **Secret Key** (starts with `sk_live_`)
- [ ] Copy **Public Key** (starts with `pk_live_`)
- [ ] Add to environment variables:
  ```bash
  PAYSTACK_SECRET_KEY=sk_live_...
  NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_live_...
  ```

#### 3. Configure Webhook
- [ ] Navigate to Settings → API Keys & Webhooks
- [ ] Click "Add Webhook URL"
- [ ] Enter: `https://yourdomain.com/api/webhooks/paystack`
- [ ] Select events to listen to:
  - `charge.success`
  - `charge.failed`
  - `transfer.success`
  - `transfer.failed`
- [ ] Copy webhook secret
- [ ] Add to environment variables:
  ```bash
  PAYSTACK_WEBHOOK_SECRET=your-webhook-secret
  ```

#### 4. Test Integration
- [ ] Make a test payment using test card: `4084084084084081`
- [ ] Verify webhook is received
- [ ] Check payment is recorded in database
- [ ] Verify email notification sent

**Verification Checklist:**
- [ ] Production keys are used (not test keys starting with `sk_test_` or `pk_test_`)
- [ ] Webhook endpoint is accessible
- [ ] Webhook signature verification works
- [ ] Test payment succeeds

---

### Mono (Banking) Setup

#### 1. Create Production Account
- [ ] Sign up at https://mono.co
- [ ] Complete business verification
- [ ] Activate production account

#### 2. Get API Keys
- [ ] Navigate to Settings → API Keys
- [ ] Copy **Secret Key**
- [ ] Copy **Public Key**
- [ ] Add to environment variables:
  ```bash
  MONO_SECRET_KEY=your-mono-secret
  NEXT_PUBLIC_MONO_PUBLIC_KEY=your-mono-public-key
  ```

#### 3. Configure Webhooks
- [ ] Navigate to Settings → Webhooks
- [ ] Add webhook URL: `https://yourdomain.com/api/webhooks/mono`
- [ ] Select events to listen to
- [ ] Save webhook secret

#### 4. Test Integration
- [ ] Test bank account connection
- [ ] Verify webhook is received
- [ ] Check account data is stored correctly

**Verification Checklist:**
- [ ] Production keys are used (not test keys)
- [ ] Webhook endpoint is accessible
- [ ] Bank connection works
- [ ] Account data syncs correctly

---

### Dojah (Identity Verification) Setup

#### 1. Create Production Account
- [ ] Sign up at https://dojah.io
- [ ] Complete business verification
- [ ] Activate production account

#### 2. Get API Credentials
- [ ] Navigate to Settings → API Keys
- [ ] Copy **App ID**
- [ ] Copy **Secret Key**
- [ ] Copy **API Key**
- [ ] Add to environment variables:
  ```bash
  DOJAH_APP_ID=your-app-id
  DOJAH_SECRET_KEY=your-secret-key
  DOJAH_API_KEY=your-api-key
  DOJAH_ENV=production
  DOJAH_BASE_URL=https://api.dojah.io
  ```

#### 3. Test Verification
- [ ] Test BVN verification with valid BVN
- [ ] Test NIN verification with valid NIN
- [ ] Test liveness check with selfie
- [ ] Test face match
- [ ] Verify all results are stored correctly

**Verification Checklist:**
- [ ] Environment is set to `production` (not `sandbox`)
- [ ] Base URL is production API (`https://api.dojah.io`)
- [ ] All verification types work
- [ ] Results are accurate

---

### Resend (Email) Setup

#### 1. Create Production Account
- [ ] Sign up at https://resend.com
- [ ] Verify email address
- [ ] Activate production account

#### 2. Get API Key
- [ ] Navigate to API Keys
- [ ] Create new API key
- [ ] Copy API key (starts with `re_`)
- [ ] Add to environment variables:
  ```bash
  RESEND_API_KEY=re_...
  FROM_EMAIL=noreply@yourdomain.com
  FROM_NAME=Doculet
  REPLY_TO_EMAIL=support@yourdomain.com
  ```

#### 3. Verify Domain
- [ ] Navigate to Domains
- [ ] Add your domain (e.g., `yourdomain.com`)
- [ ] Add DNS records:
  - SPF record
  - DKIM record
  - DMARC record (optional)
- [ ] Wait for verification (can take up to 48 hours)
- [ ] Verify domain status shows "Verified"

#### 4. Test Email Sending
- [ ] Send test email from application
- [ ] Verify email is received
- [ ] Check email appears in "Sent" folder
- [ ] Verify sender address is correct
- [ ] Test email templates

**Verification Checklist:**
- [ ] Domain is verified
- [ ] DNS records are correct
- [ ] Test emails are delivered
- [ ] Email templates render correctly
- [ ] Reply-to address works

---

### Inngest Setup

#### 1. Create Production Account
- [ ] Sign up at https://inngest.com
- [ ] Create production app
- [ ] Note app ID

#### 2. Get API Keys
- [ ] Navigate to Settings → API Keys
- [ ] Copy **Event Key**
- [ ] Copy **Signing Key**
- [ ] Add to environment variables:
  ```bash
  INNGEST_EVENT_KEY=your-event-key
  INNGEST_SIGNING_KEY=your-signing-key
  USE_INNGEST=true
  ```

#### 3. Deploy Functions
- [ ] Ensure Inngest functions are in codebase
- [ ] Deploy application
- [ ] Verify functions appear in Inngest dashboard
- [ ] Test function execution

#### 4. Configure Webhooks
- [ ] Set up webhook endpoints if needed
- [ ] Test webhook delivery

**Verification Checklist:**
- [ ] Production app is created
- [ ] Functions are deployed
- [ ] Events are being received
- [ ] Functions execute successfully
- [ ] Error handling works

---

## Environment Variables

### Required Variables Checklist

Verify all required environment variables are set in your deployment platform:

#### Supabase (Required)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` - Production Supabase URL
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Production anon key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` - Production service role key

#### Application
- [ ] `NODE_ENV=production` - Must be set to `production`
- [ ] `NEXT_PUBLIC_APP_URL` - Production application URL (e.g., `https://app.yourdomain.com`)

### Optional Variables Checklist

Verify optional variables if using those features:

#### Payment (PayStack)
- [ ] `PAYSTACK_SECRET_KEY` - Production secret key
- [ ] `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` - Production public key
- [ ] `PAYSTACK_WEBHOOK_SECRET` - Webhook secret

#### Banking (Mono)
- [ ] `MONO_SECRET_KEY` - Production secret key
- [ ] `NEXT_PUBLIC_MONO_PUBLIC_KEY` - Production public key

#### Identity (Dojah)
- [ ] `DOJAH_APP_ID` - Production app ID
- [ ] `DOJAH_SECRET_KEY` - Production secret key
- [ ] `DOJAH_API_KEY` - Production API key
- [ ] `DOJAH_ENV=production` - Must be `production`
- [ ] `DOJAH_BASE_URL=https://api.dojah.io` - Production URL

#### Email (Resend)
- [ ] `RESEND_API_KEY` - Production API key
- [ ] `FROM_EMAIL` - Verified sender email
- [ ] `FROM_NAME` - Sender display name
- [ ] `REPLY_TO_EMAIL` - Reply-to address

#### Background Jobs (Inngest)
- [ ] `INNGEST_EVENT_KEY` - Production event key
- [ ] `INNGEST_SIGNING_KEY` - Production signing key
- [ ] `USE_INNGEST=true` - Enable Inngest

#### Event Infrastructure
- [ ] `USE_EVENT_STORE=true` - Enable event storage
- [ ] `CRON_SECRET` - Secret for cron job authentication

### Verification Steps

1. **Check Deployment Platform**
   - [ ] Log into deployment platform (Vercel, AWS, etc.)
   - [ ] Navigate to Environment Variables
   - [ ] Verify all required variables are set
   - [ ] Verify no test keys are used in production

2. **Test Environment Loading**
   - [ ] Deploy application
   - [ ] Check application logs for environment validation errors
   - [ ] Verify no warnings about missing optional variables (if using those features)

3. **Verify Production Values**
   - [ ] All keys are production keys (not test keys)
   - [ ] URLs point to production services
   - [ ] No localhost URLs in production

---

## Database Setup

### Migration Verification

#### 1. Check Migrations Applied
- [ ] Connect to production database
- [ ] Run: `SELECT * FROM supabase_migrations.schema_migrations ORDER BY version;`
- [ ] Verify all migration files are listed
- [ ] Check migration timestamps are recent

#### 2. Verify Tables Exist
- [ ] Check core tables exist:
  ```sql
  SELECT table_name 
  FROM information_schema.tables 
  WHERE table_schema = 'doculet_v2';
  ```
- [ ] Verify critical tables:
  - `profiles`
  - `documents`
  - `verifications`
  - `event_outbox`
  - `event_dead_letter_queue`

#### 3. Verify RLS Policies
- [ ] Check RLS is enabled:
  ```sql
  SELECT tablename, rowsecurity 
  FROM pg_tables 
  WHERE schemaname = 'doculet_v2';
  ```
- [ ] All tables should have `rowsecurity = true`

#### 4. Test RLS Policies
- [ ] Create test user
- [ ] Verify user can only see their own data
- [ ] Verify admin can see all data
- [ ] Test role-based access

### Performance Verification

#### 1. Check Indexes
- [ ] Verify indexes exist:
  ```sql
  SELECT indexname, tablename 
  FROM pg_indexes 
  WHERE schemaname = 'doculet_v2';
  ```
- [ ] Check for indexes on frequently queried columns

#### 2. Analyze Query Performance
- [ ] Enable query logging
- [ ] Monitor slow queries
- [ ] Optimize queries taking > 100ms

#### 3. Connection Pooling
- [ ] Verify connection pooling is configured
- [ ] Check connection limits
- [ ] Monitor connection usage

---

## Security Configuration

### SSL/TLS Verification

- [ ] **SSL Certificate**
  - [ ] SSL certificate is valid
  - [ ] Certificate is not expired
  - [ ] Certificate covers all domains
  - [ ] Certificate chain is complete

- [ ] **HTTPS Enforcement**
  - [ ] All HTTP requests redirect to HTTPS
  - [ ] HSTS header is set
  - [ ] HSTS includes subdomains

### Security Headers Verification

Test that security headers are present:

```bash
curl -I https://yourdomain.com
```

Verify these headers are present:
- [ ] `Strict-Transport-Security` - HSTS header
- [ ] `Content-Security-Policy` - CSP header
- [ ] `X-Frame-Options: DENY` - Clickjacking protection
- [ ] `X-Content-Type-Options: nosniff` - MIME sniffing protection
- [ ] `Referrer-Policy` - Referrer policy
- [ ] `Permissions-Policy` - Feature permissions

### Authentication Testing

- [ ] **User Registration**
  - [ ] Test registration flow
  - [ ] Verify email verification required
  - [ ] Test password strength requirements

- [ ] **User Login**
  - [ ] Test login with correct credentials
  - [ ] Test login with incorrect credentials
  - [ ] Verify rate limiting on failed attempts
  - [ ] Test password reset flow

- [ ] **Session Management**
  - [ ] Test session expiration
  - [ ] Test logout functionality
  - [ ] Verify sessions are invalidated on logout

### Authorization Testing

- [ ] **Role-Based Access**
  - [ ] Test student role permissions
  - [ ] Test sponsor role permissions
  - [ ] Test university role permissions
  - [ ] Test admin role permissions

- [ ] **Resource Access**
  - [ ] Users can only access their own resources
  - [ ] Admin can access all resources
  - [ ] Unauthorized access returns 403

---

## Monitoring Setup

### Error Tracking (Sentry)

#### 1. Create Sentry Project
- [ ] Sign up at https://sentry.io
- [ ] Create new project for Next.js
- [ ] Copy DSN

#### 2. Configure Sentry
- [ ] Add DSN to environment variables:
  ```bash
  SENTRY_DSN=your-sentry-dsn
  ```
- [ ] Configure `sentry.client.config.ts`
- [ ] Configure `sentry.server.config.ts`
- [ ] Deploy application

#### 3. Test Error Tracking
- [ ] Trigger a test error
- [ ] Verify error appears in Sentry dashboard
- [ ] Check error context is captured
- [ ] Verify source maps work

#### 4. Set Up Alerts
- [ ] Configure error rate alerts
- [ ] Set up email/Slack notifications
- [ ] Configure alert thresholds

### Logging Setup

#### 1. Choose Logging Service
- [ ] Select logging service (Datadog, LogRocket, etc.)
- [ ] Create account and project

#### 2. Configure Logging
- [ ] Add logging service API key
- [ ] Configure log levels
- [ ] Set up log aggregation
- [ ] Configure log retention

#### 3. Test Logging
- [ ] Generate test logs
- [ ] Verify logs appear in service
- [ ] Check log search works
- [ ] Verify sensitive data is excluded

### Uptime Monitoring

#### 1. Set Up Monitoring Service
- [ ] Choose service (UptimeRobot, Pingdom, etc.)
- [ ] Create account

#### 2. Configure Monitors
- [ ] Add health check endpoint: `https://yourdomain.com/api/v2/admin/platform/health`
- [ ] Set check interval (e.g., 5 minutes)
- [ ] Configure alert contacts
- [ ] Set up status page (optional)

#### 3. Test Monitoring
- [ ] Verify health check responds
- [ ] Test alert notifications
- [ ] Verify status page updates

---

## Performance Testing

### Load Testing

#### 1. Set Up Load Testing Tool
- [ ] Choose tool (k6, Artillery, etc.)
- [ ] Create test scenarios

#### 2. Test Critical Endpoints
- [ ] User registration endpoint
- [ ] User login endpoint
- [ ] Document upload endpoint
- [ ] Payment processing endpoint

#### 3. Analyze Results
- [ ] Response times < 200ms (p95)
- [ ] Error rate < 0.1%
- [ ] Throughput meets requirements
- [ ] Identify bottlenecks

### Frontend Performance

#### 1. Run Lighthouse Audit
- [ ] Navigate to application
- [ ] Open Chrome DevTools
- [ ] Run Lighthouse audit
- [ ] Verify score > 90

#### 2. Check Bundle Size
- [ ] Run: `npm run build`
- [ ] Check bundle sizes
- [ ] Verify no large dependencies
- [ ] Optimize if needed

#### 3. Test Page Load
- [ ] Test on slow 3G connection
- [ ] Verify page loads in < 3 seconds
- [ ] Check Time to Interactive (TTI)
- [ ] Verify Core Web Vitals

---

## Documentation

### Technical Documentation

- [ ] **API Documentation**
  - [ ] Document all API endpoints
  - [ ] Include request/response examples
  - [ ] Document error codes
  - [ ] Add authentication requirements

- [ ] **Architecture Documentation**
  - [ ] Update architecture diagrams
  - [ ] Document system components
  - [ ] Document data flow
  - [ ] Document deployment process

### Operational Documentation

- [ ] **Runbooks**
  - [ ] Create runbook for common issues
  - [ ] Document incident response process
  - [ ] Document backup/restore procedures
  - [ ] Document scaling procedures

- [ ] **Monitoring Runbook**
  - [ ] Document key metrics to monitor
  - [ ] Document alert thresholds
  - [ ] Document escalation procedures
  - [ ] Document on-call rotation

---

## Final Verification Checklist

Before going to production, verify:

- [ ] All external services are configured
- [ ] All environment variables are set
- [ ] Database migrations are applied
- [ ] Security headers are present
- [ ] SSL certificate is valid
- [ ] Error tracking is configured
- [ ] Logging is configured
- [ ] Monitoring is set up
- [ ] Performance tests pass
- [ ] Security audit is complete
- [ ] Documentation is up to date
- [ ] Team is trained on procedures

---

## Support Resources

- **Environment Variables**: See `docs/ENVIRONMENT_VARIABLES.md`
- **Database Migrations**: See `PUSH_MIGRATIONS.md`
- **API Documentation**: See API route files in `src/app/api/v2/`
- **Architecture**: See `docs/DDD-IMPLEMENTATION-PLAN.md`

---

**Last Updated:** [Date]  
**Next Review:** [Date + 1 month]

