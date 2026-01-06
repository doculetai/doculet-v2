# Production Deployment Checklist

**Use this checklist before deploying to production.**

---

## Pre-Deployment

### 1. Environment Variables ✅
- [ ] Run `npm run check:env` to verify all required variables
- [ ] Set `NODE_ENV=production` in deployment platform
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL` to production URL
- [ ] Set `NEXT_PUBLIC_SUPABASE_ANON_KEY` to production key
- [ ] Set `SUPABASE_SERVICE_ROLE_KEY` to production key
- [ ] Set `NEXT_PUBLIC_APP_URL` to production URL
- [ ] Verify no test keys are used (check output of `npm run check:env`)

**Command:** `npm run check:env`

### 2. Database Migrations ✅
- [ ] All migrations applied to production database
- [ ] Verify migrations: `npm run verify:migrations`
- [ ] Test RLS policies work correctly
- [ ] Verify indexes exist

**Command:** `npm run verify:migrations`

### 3. Code Verification ✅
- [ ] Run production readiness check: `npm run verify:production`
- [ ] Fix any critical issues found
- [ ] TypeScript compiles: `npm run typecheck`
- [ ] Linting passes: `npm run lint`
- [ ] Build succeeds: `npm run build`

**Commands:**
```bash
npm run verify:production
npm run typecheck
npm run lint
npm run build
```

### 4. External Services Configuration
- [ ] **PayStack:** Production account, keys, webhook configured
- [ ] **Dojah:** Production account, keys, environment set to production
- [ ] **Mono:** Production account, keys configured (if using)
- [ ] **Resend:** Domain verified, DNS records set, API key configured
- [ ] **Inngest:** Production app created, keys configured

**Reference:** `docs/PRODUCTION_VERIFICATION_GUIDE.md`

### 5. Security
- [ ] SSL certificate configured
- [ ] HTTPS redirect working
- [ ] Security headers verified
- [ ] Webhook secrets set
- [ ] CRON_SECRET set

---

## Deployment

### 6. Deploy Application
- [ ] Deploy to production environment
- [ ] Verify deployment succeeded
- [ ] Check deployment logs for errors

### 7. Post-Deployment Verification
- [ ] Application loads: `https://yourdomain.com`
- [ ] Health check responds: `https://yourdomain.com/api/v2/admin/platform/health`
- [ ] Database connection works
- [ ] Authentication works (test login)
- [ ] API endpoints respond

---

## Post-Deployment

### 8. Monitoring Setup
- [ ] Error tracking configured (Sentry)
- [ ] Uptime monitoring configured
- [ ] Log aggregation configured
- [ ] Alerts configured

### 9. Testing
- [ ] Smoke tests pass
- [ ] Critical user flows work
- [ ] Payment processing works
- [ ] Email notifications work
- [ ] Webhooks receive events

### 10. Documentation
- [ ] Update deployment documentation
- [ ] Document any production-specific configurations
- [ ] Update runbooks if needed

---

## Quick Commands

```bash
# Check environment variables
npm run check:env

# Verify production readiness
npm run verify:production

# Verify migrations
npm run verify:migrations

# Build for production
npm run build

# Type check
npm run typecheck

# Lint
npm run lint
```

---

## Emergency Contacts

- **Deployment Platform:** [Your platform]
- **Database:** [Your database admin]
- **External Services:** [Contact info]

---

**Last Updated:** 2026-01-06

