# Doculet V2 - Full Feature Parity Implementation Plan

## Overview

**Goal**: Achieve full feature parity with doculet-fresh using DDD + Clean Architecture
**Team**: Small (2-3 developers)
**Migration**: Fresh start (no data migration)
**Architecture**: Domain-Driven Design with CQRS pattern (already established)

---

## Decision Summary

| Category | Decision |
|----------|----------|
| Auth Methods | Email/password + Google OAuth + Magic links |
| 2FA | TOTP only (authenticator apps) |
| Onboarding | Skippable with persistent checklist |
| Sessions | 24-hour expiry |
| AI Provider | Claude primary, OpenAI fallback |
| OCR | Tesseract (self-hosted) |
| Bank Integration | Upload PDF + Mono Connect |
| Payments | Paystack only |
| Subscriptions | Simple tiers (Free/Basic/Premium) |
| Wallet | Credits only, no withdrawals |
| Certificates | Full transparency, configurable expiry |
| Credentials | PDF + W3C Verifiable Credentials |
| Notifications | All channels (email, in-app, SMS, push) |
| Charts | Recharts |
| Testing | Full pyramid (unit, integration, E2E, visual) |
| Storage | Vercel Blob |
| Caching | Full cache (HTTP, KV, query, edge) |

---

## Phase 1: Authentication & Core User Flows
**Priority**: Critical | **Effort**: 1-2 weeks

### 1.1 Auth Pages (Public Routes)
Create in `src/app/(auth)/`:
- `/login/page.tsx` - Email/password + Google + Magic link
- `/signup/page.tsx` - Role selection, email verification
- `/forgot-password/page.tsx` - Password reset request
- `/reset-password/page.tsx` - Password reset form
- `/verify-email/page.tsx` - Email verification landing
- `/auth/callback/route.ts` - OAuth callback handler

### 1.2 Domain Layer
```
src/domain/auth/
├── aggregates/
│   └── auth-session.ts          # Session aggregate
├── value-objects/
│   ├── password.ts              # Password with hashing
│   ├── magic-link-token.ts      # Magic link token
│   ├── totp-secret.ts           # TOTP secret
│   └── device-fingerprint.ts    # Device fingerprint
├── entities/
│   ├── login-attempt.ts         # Track login attempts
│   └── trusted-device.ts        # Remembered devices
├── events/
│   └── auth-events.ts           # Login, logout, password change
├── services/
│   └── auth-domain-service.ts   # Auth business logic
└── repositories/
    └── session-repository.ts    # Session repository interface
```

### 1.3 Application Layer
```
src/application/auth/
├── commands/
│   ├── login.ts                 # Email/password login
│   ├── login-with-google.ts     # Google OAuth
│   ├── login-with-magic-link.ts # Magic link
│   ├── logout.ts                # Logout
│   ├── request-password-reset.ts
│   ├── reset-password.ts
│   ├── enable-totp.ts           # Enable 2FA
│   ├── verify-totp.ts           # Verify 2FA code
│   └── disable-totp.ts
├── queries/
│   ├── get-current-session.ts
│   ├── get-active-sessions.ts
│   └── get-totp-status.ts
└── dto/
    └── auth-dto.ts
```

### 1.4 Infrastructure
```
src/infrastructure/auth/
├── supabase-auth-service.ts     # Supabase Auth integration
├── google-oauth-provider.ts     # Google OAuth
├── magic-link-service.ts        # Magic link generation/verification
├── totp-service.ts              # TOTP generation/verification
├── device-fingerprint-service.ts
└── session-repository.ts        # Supabase session storage
```

### 1.5 API Routes
```
src/app/api/v2/auth/
├── login/route.ts
├── logout/route.ts
├── register/route.ts
├── magic-link/route.ts
├── password-reset/route.ts
├── verify-email/route.ts
├── google/route.ts
├── google/callback/route.ts
├── totp/
│   ├── setup/route.ts
│   ├── verify/route.ts
│   └── disable/route.ts
└── sessions/
    ├── route.ts                 # List active sessions
    └── [id]/route.ts            # Revoke session
```

### 1.6 Onboarding Flow
```
src/app/(dashboard)/onboarding/
├── page.tsx                     # Onboarding wizard
├── components/
│   ├── OnboardingWizard.tsx
│   ├── ProfileStep.tsx
│   ├── KYCStep.tsx              # BVN/NIN verification
│   ├── FirstDocumentStep.tsx
│   └── CompletionStep.tsx
└── layout.tsx

src/domain/user/
├── value-objects/
│   └── onboarding-status.ts     # Track onboarding progress
└── events/
    └── onboarding-events.ts     # OnboardingStepCompleted, OnboardingCompleted
```

---

## Phase 2: Settings & Profile Management
**Priority**: High | **Effort**: 1 week

### 2.1 Settings Pages (All Roles)
```
src/app/(dashboard)/[role]/settings/
├── page.tsx                     # Settings overview/redirect
├── profile/page.tsx             # Name, avatar, bio
├── security/page.tsx            # Password, 2FA, sessions
├── notifications/page.tsx       # Per-channel, per-event preferences
├── privacy/page.tsx             # Data export, account deletion
└── appearance/page.tsx          # Theme, language
```

### 2.2 Domain Layer
```
src/domain/user/
├── value-objects/
│   ├── notification-preferences.ts
│   ├── privacy-settings.ts
│   └── theme-preference.ts
├── entities/
│   └── user-settings.ts
└── events/
    └── settings-events.ts
```

### 2.3 Application Layer
```
src/application/user/
├── commands/
│   ├── update-profile.ts
│   ├── update-notification-preferences.ts
│   ├── update-privacy-settings.ts
│   ├── request-data-export.ts
│   ├── request-account-deletion.ts
│   └── update-theme.ts
└── queries/
    ├── get-user-settings.ts
    └── get-notification-preferences.ts
```

### 2.4 Role-Specific Settings
- **Student**: Visibility to sponsors, default share preferences
- **Sponsor**: Company profile, sponsorship limits, KYC status
- **University**: Institution branding, document requirements, API config, team management
- **Admin**: Platform config, feature flags, email templates

---

## Phase 3: Notifications System
**Priority**: High | **Effort**: 1-2 weeks

### 3.1 Domain Layer
```
src/domain/notification/
├── aggregates/
│   └── notification.ts
├── value-objects/
│   ├── notification-channel.ts  # email, in-app, sms, push
│   ├── notification-type.ts     # document_verified, payment_received, etc.
│   └── notification-status.ts   # pending, sent, read, failed
├── entities/
│   └── notification-template.ts
├── events/
│   └── notification-events.ts
└── repositories/
    └── notification-repository.ts
```

### 3.2 Infrastructure
```
src/infrastructure/notifications/
├── channels/
│   ├── email-channel.ts         # Resend integration
│   ├── sms-channel.ts           # Termii integration
│   ├── push-channel.ts          # Web Push
│   └── in-app-channel.ts        # Database + realtime
├── templates/
│   ├── email-templates/         # React Email templates
│   └── sms-templates/
├── notification-dispatcher.ts   # Route to correct channel
└── notification-repository.ts
```

### 3.3 UI Components
```
src/interface/components/notifications/
├── NotificationCenter.tsx       # Dropdown notification list
├── NotificationBell.tsx         # Bell icon with badge
├── NotificationItem.tsx         # Individual notification
├── NotificationPreferences.tsx  # Settings form
└── Toast.tsx                    # Toast notifications
```

### 3.4 Real-time
- Supabase Realtime for in-app notifications
- Web Push via service worker
- SMS via Termii for critical alerts

---

## Phase 4: AI Verification Pipeline
**Priority**: Critical | **Effort**: 2-3 weeks

### 4.1 Domain Layer
```
src/domain/verification/
├── aggregates/
│   └── verification.ts          # Already exists, enhance
├── value-objects/
│   ├── ocr-result.ts
│   ├── ai-analysis-result.ts
│   ├── fraud-signals.ts
│   └── verification-confidence.ts
├── entities/
│   ├── verification-step.ts     # Track pipeline steps
│   └── fraud-signal.ts
├── services/
│   ├── trust-score-calculator.ts
│   └── fraud-detection-service.ts
└── events/
    └── verification-events.ts   # Already exists, enhance
```

### 4.2 Infrastructure - AI/ML
```
src/infrastructure/ai/
├── providers/
│   ├── claude-provider.ts       # Anthropic Claude
│   ├── openai-provider.ts       # OpenAI GPT-4
│   └── ai-provider-factory.ts   # Factory with fallback
├── ocr/
│   ├── tesseract-service.ts     # Tesseract.js OCR
│   └── ocr-preprocessor.ts      # Image preprocessing
├── analysis/
│   ├── document-analyzer.ts     # AI document analysis
│   ├── fraud-detector.ts        # Fraud signal detection
│   └── data-extractor.ts        # Extract structured data
└── ml/
    ├── fraud-predictor.ts       # ML fraud prediction
    └── network-analyzer.ts      # Linked account analysis
```

### 4.3 Verification Pipeline
```
src/infrastructure/verification/
├── pipeline/
│   ├── verification-pipeline.ts # Orchestrate steps
│   ├── steps/
│   │   ├── upload-step.ts
│   │   ├── ocr-step.ts
│   │   ├── ai-analysis-step.ts
│   │   ├── fraud-check-step.ts
│   │   ├── trust-score-step.ts
│   │   └── certificate-step.ts
│   └── handlers/
│       ├── low-confidence-handler.ts  # Re-upload request
│       ├── manual-review-handler.ts   # Queue for admin
│       └── rejection-handler.ts
└── queue/
    └── verification-queue.ts    # Inngest function
```

### 4.4 Inngest Functions
```
src/infrastructure/inngest/functions/verification/
├── process-document.ts          # Main pipeline function
├── retry-ocr.ts                 # OCR retry with different settings
├── request-manual-review.ts     # Notify admin
└── generate-certificate.ts      # Certificate generation
```

---

## Phase 5: Banking Integration
**Priority**: High | **Effort**: 1-2 weeks

### 5.1 Domain Layer
```
src/domain/banking/
├── aggregates/
│   ├── bank-account.ts          # Already exists, enhance
│   └── bank-statement.ts        # Already exists, enhance
├── value-objects/
│   ├── account-balance.ts
│   ├── transaction-category.ts
│   └── statement-analysis.ts
├── services/
│   └── statement-analyzer-service.ts
└── events/
    └── banking-events.ts
```

### 5.2 Infrastructure - Mono
```
src/infrastructure/services/mono/
├── mono-client.ts               # Already exists
├── mono-connect-service.ts      # Widget integration
├── mono-statement-service.ts    # Statement fetching
├── mono-webhook-handler.ts      # Webhook processing
└── mono-account-repository.ts
```

### 5.3 Statement Analysis
```
src/infrastructure/banking/
├── statement-parser.ts          # Parse PDF statements
├── transaction-categorizer.ts   # Categorize transactions
├── balance-analyzer.ts          # Average balance, trends
└── income-verifier.ts           # Verify income sources
```

### 5.4 UI Components
```
src/interface/components/banking/
├── MonoConnectButton.tsx        # Mono widget trigger
├── BankAccountCard.tsx          # Display linked account
├── StatementUploader.tsx        # Manual PDF upload
├── StatementAnalysis.tsx        # Analysis results display
└── BalanceChart.tsx             # Balance over time
```

---

## Phase 6: Certificates & Credentials
**Priority**: Critical | **Effort**: 1-2 weeks

### 6.1 Domain Layer
```
src/domain/certificate/
├── aggregates/
│   └── certificate.ts
├── value-objects/
│   ├── certificate-id.ts
│   ├── certificate-status.ts
│   ├── certificate-content.ts
│   ├── digital-signature.ts
│   └── qr-code-data.ts
├── entities/
│   └── certificate-access.ts    # Track who accessed
├── events/
│   └── certificate-events.ts
└── repositories/
    └── certificate-repository.ts
```

### 6.2 Infrastructure
```
src/infrastructure/certificates/
├── pdf-generator.ts             # PDF certificate generation
├── qr-code-generator.ts         # QR code with verification URL
├── digital-signer.ts            # Cryptographic signing
├── w3c-vc-issuer.ts             # W3C Verifiable Credentials
└── certificate-repository.ts
```

### 6.3 Public Verification Pages
```
src/app/(public)/
├── certificate/[id]/page.tsx    # Certificate view
├── verify/[token]/page.tsx      # Token verification
├── share/[token]/page.tsx       # Share link view
└── components/
    ├── CertificateView.tsx
    ├── VerificationChain.tsx    # Show verification steps
    ├── TrustScoreBadge.tsx
    └── RequestAccessForm.tsx    # Request full details
```

### 6.4 Share Links
```
src/domain/sharing/
├── aggregates/
│   └── share-link.ts
├── value-objects/
│   ├── share-token.ts
│   ├── share-expiry.ts
│   ├── access-limit.ts
│   └── share-password.ts        # Optional password
├── events/
│   └── share-events.ts
└── repositories/
    └── share-link-repository.ts
```

---

## Phase 7: Payments & Subscriptions
**Priority**: Critical | **Effort**: 1-2 weeks

### 7.1 Domain Layer (Enhance Existing)
```
src/domain/payment/
├── aggregates/
│   ├── subscription.ts          # Already exists, enhance
│   └── wallet.ts                # Already exists
├── value-objects/
│   ├── plan-tier.ts             # free, basic, premium
│   ├── billing-cycle.ts         # monthly, yearly
│   └── subscription-status.ts
├── services/
│   └── subscription-service.ts
└── events/
    └── subscription-events.ts
```

### 7.2 Infrastructure - Paystack
```
src/infrastructure/services/paystack/
├── paystack-client.ts           # Already exists
├── subscription-service.ts      # Subscription management
├── webhook-handler.ts           # Webhook processing
└── plan-config.ts               # Plan definitions
```

### 7.3 Subscription Tiers
```typescript
// Free Tier
- 3 document verifications/month
- Basic trust score
- Email support

// Basic Tier (₦5,000/month)
- 20 verifications/month
- Full AI analysis
- Priority support
- Share links

// Premium Tier (₦15,000/month)
- Unlimited verifications
- Advanced fraud detection
- API access
- Dedicated support
```

### 7.4 UI Components
```
src/interface/components/payments/
├── PricingTable.tsx             # Plan comparison
├── SubscriptionCard.tsx         # Current subscription
├── PaymentModal.tsx             # Paystack checkout
├── BillingHistory.tsx           # Transaction history
└── UpgradePrompt.tsx            # Upgrade CTA
```

---

## Phase 8: Admin Dashboard
**Priority**: High | **Effort**: 2-3 weeks

### 8.1 User Management
```
src/app/(dashboard)/admin/users/
├── page.tsx                     # User list with filters
├── [id]/page.tsx                # User detail
├── components/
│   ├── UserTable.tsx
│   ├── UserFilters.tsx
│   ├── UserDetailPanel.tsx
│   ├── ImpersonateButton.tsx
│   └── BulkActionsBar.tsx
```

### 8.2 Fraud Management
```
src/app/(dashboard)/admin/fraud/
├── page.tsx                     # Fraud queue
├── network/page.tsx             # Network graph
├── rules/page.tsx               # Fraud rules config
├── components/
│   ├── FraudQueue.tsx
│   ├── FraudReviewCard.tsx
│   ├── NetworkGraph.tsx         # D3.js visualization
│   └── RulesEditor.tsx
```

### 8.3 Audit Logs
```
src/app/(dashboard)/admin/audit/
├── page.tsx                     # Audit log viewer
├── components/
│   ├── AuditLogTable.tsx
│   ├── AuditFilters.tsx
│   └── AuditExport.tsx

src/domain/audit/
├── aggregates/
│   └── audit-log.ts
├── value-objects/
│   ├── audit-action.ts
│   ├── audit-actor.ts
│   └── audit-resource.ts
└── repositories/
    └── audit-repository.ts      # Immutable append-only
```

### 8.4 Email Templates
```
src/app/(dashboard)/admin/emails/
├── page.tsx                     # Template list
├── [id]/page.tsx                # Template editor
├── components/
│   ├── TemplateList.tsx
│   ├── TemplateEditor.tsx       # WYSIWYG editor
│   └── TemplatePreview.tsx
```

### 8.5 Feature Flags
```
src/app/(dashboard)/admin/features/
├── page.tsx                     # Feature flag list
├── components/
│   ├── FeatureFlagTable.tsx
│   └── FeatureFlagEditor.tsx

src/infrastructure/features/
├── feature-flag-service.ts
├── feature-repository.ts
└── vercel-edge-config.ts        # Edge Config integration
```

### 8.6 Analytics Dashboard
```
src/app/(dashboard)/admin/analytics/
├── page.tsx
├── components/
│   ├── MetricsOverview.tsx      # Key metrics cards
│   ├── UserGrowthChart.tsx      # Recharts line chart
│   ├── VerificationStats.tsx    # Bar chart
│   ├── RevenueChart.tsx         # Area chart
│   └── DateRangePicker.tsx
```

---

## Phase 9: University Features
**Priority**: High | **Effort**: 2 weeks

### 9.1 Team Management
```
src/domain/university/
├── aggregates/
│   └── university-team.ts
├── entities/
│   ├── team-member.ts
│   └── team-invitation.ts
├── value-objects/
│   ├── team-role.ts             # admin, reviewer, viewer
│   ├── department.ts
│   └── custom-permission.ts
└── events/
    └── team-events.ts

src/app/(dashboard)/university/team/
├── page.tsx                     # Team member list
├── invite/page.tsx              # Invite new member
├── roles/page.tsx               # Role management
└── components/
    ├── TeamTable.tsx
    ├── InviteModal.tsx
    └── RoleEditor.tsx
```

### 9.2 SSO Integration
```
src/infrastructure/auth/sso/
├── saml-provider.ts             # SAML 2.0
├── oidc-provider.ts             # OpenID Connect
└── sso-config-repository.ts

src/app/(dashboard)/university/settings/sso/
├── page.tsx
└── components/
    ├── SSOConfigForm.tsx
    └── SSOTestButton.tsx
```

### 9.3 API Access
```
src/app/(dashboard)/university/api/
├── page.tsx                     # API key management
├── docs/page.tsx                # API documentation
├── webhooks/page.tsx            # Webhook configuration
├── components/
│   ├── APIKeyTable.tsx
│   ├── CreateKeyModal.tsx
│   ├── WebhookConfig.tsx
│   └── UsageStats.tsx

src/infrastructure/api/
├── api-key-service.ts
├── rate-limiter.ts
└── webhook-sender.ts
```

### 9.4 Embeddable Widget
```
src/app/api/v2/widget/
├── embed.js/route.ts            # JavaScript embed
├── verify/route.ts              # Widget verification endpoint
└── styles.css/route.ts          # Widget styles
```

---

## Phase 10: Sponsor Features
**Priority**: High | **Effort**: 1-2 weeks

### 10.1 Enhanced KYC
```
src/domain/sponsor/
├── aggregates/
│   └── sponsor-profile.ts
├── value-objects/
│   ├── kyc-status.ts
│   ├── company-registration.ts  # CAC details
│   └── proof-of-funds.ts
├── entities/
│   └── director-verification.ts
└── events/
    └── sponsor-kyc-events.ts

src/app/(dashboard)/sponsor/kyc/
├── page.tsx                     # KYC wizard
├── components/
│   ├── KYCWizard.tsx
│   ├── BVNStep.tsx
│   ├── CompanyVerificationStep.tsx
│   ├── ProofOfFundsStep.tsx
│   └── DirectorVerificationStep.tsx
```

### 10.2 Digital Attestations
```
src/domain/attestation/
├── aggregates/
│   └── attestation.ts
├── value-objects/
│   ├── attestation-signature.ts # Cryptographic signature
│   └── attestation-content.ts
├── events/
│   └── attestation-events.ts
└── repositories/
    └── attestation-repository.ts

src/infrastructure/attestation/
├── digital-signer.ts            # Ed25519 signing
└── attestation-pdf-generator.ts
```

---

## Phase 11: Marketing & Public Pages
**Priority**: Medium | **Effort**: 1 week

### 11.1 Public Pages
```
src/app/(marketing)/
├── page.tsx                     # Landing page
├── about/page.tsx
├── how-it-works/page.tsx
├── pricing/page.tsx
├── contact/page.tsx
├── faq/page.tsx
├── privacy/page.tsx
├── terms/page.tsx
├── layout.tsx                   # Marketing layout
└── components/
    ├── MarketingHeader.tsx
    ├── MarketingFooter.tsx
    ├── HeroSection.tsx
    ├── FeaturesSection.tsx
    ├── PricingSection.tsx
    ├── TestimonialCarousel.tsx
    └── CTASection.tsx
```

### 11.2 SEO
```
src/app/(marketing)/
├── sitemap.ts                   # Dynamic sitemap
├── robots.ts                    # Robots.txt
└── opengraph-image.tsx          # OG image generation

src/interface/components/seo/
├── JsonLd.tsx                   # Structured data
└── MetaTags.tsx
```

---

## Phase 12: Help & Support System
**Priority**: Medium | **Effort**: 1-2 weeks

### 12.1 Help Widget
```
src/interface/components/help/
├── HelpWidget.tsx               # Floating help button
├── HelpModal.tsx                # Help modal with search
├── ArticleViewer.tsx            # View help article
├── ContactForm.tsx              # Submit ticket
└── ChatWidget.tsx               # Live chat (Crisp/Intercom)
```

### 12.2 Ticket System
```
src/domain/support/
├── aggregates/
│   └── support-ticket.ts
├── value-objects/
│   ├── ticket-priority.ts
│   ├── ticket-status.ts
│   └── ticket-category.ts
└── events/
    └── ticket-events.ts

src/app/(dashboard)/admin/support/
├── page.tsx                     # Ticket queue
├── [id]/page.tsx                # Ticket detail
└── components/
    ├── TicketQueue.tsx
    ├── TicketDetail.tsx
    └── TicketResponse.tsx
```

### 12.3 Onboarding Tours
```
src/interface/components/onboarding/
├── TourProvider.tsx             # Tour context
├── TourStep.tsx                 # Individual step
├── TourSpotlight.tsx            # Highlight element
└── tours/
    ├── student-tour.ts
    ├── sponsor-tour.ts
    └── university-tour.ts
```

---

## Phase 13: Command Palette & Search
**Priority**: Medium | **Effort**: 1 week

### 13.1 Command Palette
```
src/interface/components/command-palette/
├── CommandPalette.tsx           # Main component (Cmd+K)
├── CommandInput.tsx             # Search input
├── CommandList.tsx              # Results list
├── CommandItem.tsx              # Individual result
├── CommandGroup.tsx             # Grouped results
└── commands/
    ├── navigation-commands.ts   # Go to pages
    ├── document-commands.ts     # Search documents
    ├── user-commands.ts         # Search users (admin)
    └── action-commands.ts       # Quick actions
```

### 13.2 Search Infrastructure
```
src/infrastructure/search/
├── search-service.ts            # Unified search
├── document-indexer.ts          # Index documents
└── user-indexer.ts              # Index users
```

---

## Phase 14: Status Page & Monitoring
**Priority**: Medium | **Effort**: 1 week

### 14.1 Status Page
```
src/app/(public)/status/
├── page.tsx                     # Status overview
├── history/page.tsx             # Incident history
├── subscribe/page.tsx           # Subscribe to updates
└── components/
    ├── ServiceStatus.tsx
    ├── IncidentTimeline.tsx
    ├── UptimeChart.tsx
    └── SubscribeForm.tsx

src/domain/status/
├── aggregates/
│   └── incident.ts
├── value-objects/
│   ├── service-status.ts        # operational, degraded, outage
│   └── incident-severity.ts
└── events/
    └── status-events.ts
```

### 14.2 Job Monitoring
```
src/app/(dashboard)/admin/jobs/
├── page.tsx                     # Job overview
├── failed/page.tsx              # Failed jobs (DLQ)
├── components/
│   ├── JobQueue.tsx
│   ├── JobMetrics.tsx
│   ├── FailedJobList.tsx
│   └── RetryButton.tsx
```

---

## Phase 15: Testing & Documentation
**Priority**: High | **Effort**: Ongoing

### 15.1 Unit Tests (Vitest)
```
src/domain/**/*.test.ts          # Domain logic tests
src/application/**/*.test.ts     # Use case tests
```

### 15.2 Integration Tests
```
tests/integration/
├── api/                         # API route tests
├── repositories/                # Repository tests
└── services/                    # Service tests
```

### 15.3 E2E Tests (Playwright)
```
tests/e2e/
├── auth.spec.ts                 # Auth flows
├── document-upload.spec.ts      # Upload & verify
├── payment.spec.ts              # Payment flows
└── admin.spec.ts                # Admin actions
```

### 15.4 Storybook
```
src/interface/components/**/*.stories.tsx
.storybook/
├── main.ts
├── preview.ts
└── design-tokens.ts
```

---

## Phase 16: Security & Caching
**Priority**: High | **Effort**: 1 week

### 16.1 Security
```
src/infrastructure/security/
├── rate-limiter.ts              # Per-endpoint rate limits
├── csrf-protection.ts           # CSRF tokens
├── device-fingerprint.ts        # Device tracking
├── suspicious-activity.ts       # Detect anomalies
├── ip-allowlist.ts              # IP restrictions
└── security-headers.ts          # CSP, HSTS, etc.
```

### 16.2 Caching
```
src/infrastructure/cache/
├── vercel-kv.ts                 # Vercel KV integration
├── query-cache.ts               # Query result caching
├── edge-cache.ts                # Edge caching config
└── cache-invalidation.ts        # Invalidation strategies
```

---

## Implementation Order

### Sprint 1 (Week 1-2): Foundation
1. Auth pages (login, signup, password reset)
2. 2FA (TOTP) implementation
3. Onboarding flow (skippable)
4. Settings pages (profile, security, notifications)

### Sprint 2 (Week 3-4): Verification Pipeline
1. Tesseract OCR integration
2. Claude + OpenAI AI providers
3. Fraud detection service
4. Verification pipeline orchestration
5. Low-confidence handling (re-upload, queue, reject)

### Sprint 3 (Week 5-6): Banking & Payments
1. Mono Connect integration
2. Statement upload + parsing
3. Statement analysis
4. Paystack subscription tiers
5. Wallet credits system

### Sprint 4 (Week 7-8): Certificates & Sharing
1. Certificate PDF generation
2. W3C Verifiable Credentials
3. QR codes + digital signatures
4. Share links (full control)
5. Public verification pages

### Sprint 5 (Week 9-10): Notifications & Admin
1. All notification channels
2. Admin user management
3. Fraud queue + ML
4. Audit logging
5. Feature flags

### Sprint 6 (Week 11-12): University & Sponsor
1. University team management
2. SSO (SAML/OIDC)
3. API keys + webhooks
4. Sponsor KYC (enhanced + corporate)
5. Digital attestations

### Sprint 7 (Week 13-14): Polish & Launch
1. Marketing pages
2. Help & support system
3. Command palette
4. Status page
5. Testing suite
6. Storybook documentation

---

## Critical Files to Modify/Create

### Domain Layer (New Bounded Contexts)
- `src/domain/auth/` - New
- `src/domain/notification/` - New
- `src/domain/certificate/` - New
- `src/domain/sharing/` - New
- `src/domain/audit/` - New
- `src/domain/support/` - New
- `src/domain/status/` - New

### Infrastructure Layer
- `src/infrastructure/ai/` - New
- `src/infrastructure/ocr/` - New
- `src/infrastructure/notifications/` - New
- `src/infrastructure/certificates/` - New
- `src/infrastructure/security/` - New
- `src/infrastructure/cache/` - New
- `src/infrastructure/search/` - New

### Interface Layer
- `src/interface/components/` - Expand significantly
- `src/app/(auth)/` - New
- `src/app/(marketing)/` - New
- `src/app/(public)/` - New

### API Routes
- `src/app/api/v2/auth/` - New
- `src/app/api/v2/notifications/` - New
- `src/app/api/v2/certificates/` - New
- `src/app/api/v2/share-links/` - New
- `src/app/api/v2/widget/` - New
