#!/bin/bash

# Setup Environment Variables Script
# This script creates .env.local with variables from doculet-fresh

set -e

DOCULET_FRESH_PATH="/Users/goldmay/doculet-fresh"
ENV_LOCAL_PATH=".env.local"

echo "🚀 Setting up environment variables for doculet-v2..."

# Check if doculet-fresh exists
if [ ! -d "$DOCULET_FRESH_PATH" ]; then
  echo "❌ Error: doculet-fresh not found at $DOCULET_FRESH_PATH"
  exit 1
fi

# Check if .env.local already exists
if [ -f "$ENV_LOCAL_PATH" ]; then
  echo "⚠️  .env.local already exists. Creating backup..."
  cp "$ENV_LOCAL_PATH" "${ENV_LOCAL_PATH}.backup.$(date +%Y%m%d_%H%M%S)"
fi

# Extract variables from doculet-fresh
echo "📦 Extracting variables from doculet-fresh..."

# Get PayStack variables
PAYSTACK_SECRET_KEY=$(grep "^PAYSTACK_SECRET_KEY=" "$DOCULET_FRESH_PATH/.env.local" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=$(grep "^NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=" "$DOCULET_FRESH_PATH/.env.local" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")

# Get Mono variables
MONO_SECRET_KEY=$(grep "^MONO_SECRET_KEY=" "$DOCULET_FRESH_PATH/.env.local" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")
NEXT_PUBLIC_MONO_PUBLIC_KEY=$(grep "^NEXT_PUBLIC_MONO_PUBLIC_KEY=" "$DOCULET_FRESH_PATH/.env.local" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")

# Get Dojah variables
DOJAH_APP_ID=$(grep "^DOJAH_APP_ID=" "$DOCULET_FRESH_PATH/.env.local" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")
DOJAH_SECRET_KEY=$(grep "^DOJAH_SECRET_KEY=" "$DOCULET_FRESH_PATH/.env.local" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")

# Get Email variables
RESEND_API_KEY=$(grep "^RESEND_API_KEY=" "$DOCULET_FRESH_PATH/.env.local" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")

# Get Inngest variables (from doculet-v2 existing .env.local if exists)
INNGEST_EVENT_KEY=$(grep "^INNGEST_EVENT_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "hK6Q8w18OoAXUFWljysdHQT7F_a_JfbEtsohqcU6NIUsjaHI2s4mpRZkX_46uIySCJHD22Puk_-TYvHDcMO6ow")
INNGEST_SIGNING_KEY=$(grep "^INNGEST_SIGNING_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "signkey-prod-dfdb019a24526a73ae3f0f29dc16735347aa6a57a0e6793c95734839662c469d")

# Get Supabase variables (from doculet-v2 existing .env.local if exists)
NEXT_PUBLIC_SUPABASE_URL=$(grep "^NEXT_PUBLIC_SUPABASE_URL=" "$ENV_LOCAL_PATH" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")
NEXT_PUBLIC_SUPABASE_ANON_KEY=$(grep "^NEXT_PUBLIC_SUPABASE_ANON_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")
SUPABASE_SERVICE_ROLE_KEY=$(grep "^SUPABASE_SERVICE_ROLE_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | cut -d'=' -f2 | tr -d '"' || echo "")

# Create .env.local file
cat > "$ENV_LOCAL_PATH" << EOF
# =============================================================================
# Doculet V2 Environment Variables
# =============================================================================
# Generated on $(date)
# Integration keys (PayStack, Mono, Dojah) pulled from doculet-fresh
# Supabase variables from new doculet-v2 database setup
# =============================================================================

# =============================================================================
# Supabase Configuration (NEW DATABASE SETUP)
# =============================================================================
NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-https://lkbomwzfkuigafgxwyvg.supabase.co}"
NEXT_PUBLIC_SUPABASE_ANON_KEY="${NEXT_PUBLIC_SUPABASE_ANON_KEY}"
SUPABASE_SERVICE_ROLE_KEY="${SUPABASE_SERVICE_ROLE_KEY}"

# =============================================================================
# PayStack Configuration (from doculet-fresh)
# =============================================================================
PAYSTACK_SECRET_KEY="${PAYSTACK_SECRET_KEY}"
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY="${NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY}"
PAYSTACK_PUBLIC_KEY="${NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY}"
PAYSTACK_WEBHOOK_SECRET=""
PAYSTACK_BASE_URL="https://api.paystack.co"

# PayStack Subscription Plans (optional)
PAYSTACK_BASIC_MONTHLY_PLAN=""
PAYSTACK_BASIC_YEARLY_PLAN=""
PAYSTACK_PRO_MONTHLY_PLAN=""
PAYSTACK_PRO_YEARLY_PLAN=""
PAYSTACK_ENTERPRISE_MONTHLY_PLAN=""
PAYSTACK_ENTERPRISE_YEARLY_PLAN=""

# =============================================================================
# Mono Banking Configuration (from doculet-fresh)
# =============================================================================
MONO_SECRET_KEY="${MONO_SECRET_KEY}"
MONO_PUBLIC_KEY="${NEXT_PUBLIC_MONO_PUBLIC_KEY}"
NEXT_PUBLIC_MONO_PUBLIC_KEY="${NEXT_PUBLIC_MONO_PUBLIC_KEY}"
MONO_BASE_URL="https://api.withmono.com"

# =============================================================================
# Dojah Identity Verification Configuration (from doculet-fresh)
# =============================================================================
DOJAH_APP_ID="${DOJAH_APP_ID}"
DOJAH_SECRET_KEY="${DOJAH_SECRET_KEY}"
DOJAH_PUBLIC_KEY=""
NEXT_PUBLIC_DOJAH_APP_ID="${DOJAH_APP_ID}"
NEXT_PUBLIC_DOJAH_PUBLIC_KEY=""
DOJAH_BASE_URL="https://sandbox.dojah.io"
DOJAH_ENV="sandbox"

# =============================================================================
# Email Configuration (from doculet-fresh)
# =============================================================================
RESEND_API_KEY="${RESEND_API_KEY}"
FROM_EMAIL="noreply@doculet.dev"
FROM_NAME="Doculet"
REPLY_TO_EMAIL="support@doculet.dev"

# =============================================================================
# Application Configuration
# =============================================================================
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# =============================================================================
# Inngest Configuration
# =============================================================================
INNGEST_EVENT_KEY="${INNGEST_EVENT_KEY}"
INNGEST_SIGNING_KEY="${INNGEST_SIGNING_KEY}"

# =============================================================================
# Event Infrastructure
# =============================================================================
USE_EVENT_STORE=true
USE_INNGEST=true

# =============================================================================
# Vercel Blob Storage (from doculet-fresh)
# =============================================================================
BLOB_READ_WRITE_TOKEN="vercel_blob_rw_74SKpp3enuoJSFAt_76WmgcPriY1WsIeevSXsy1KZG3Kf66"
EOF

echo "✅ Environment variables setup complete!"
echo ""
echo "📝 Created/updated: $ENV_LOCAL_PATH"
echo ""
echo "⚠️  Please verify the following variables are set correctly:"
echo "   - NEXT_PUBLIC_SUPABASE_URL (new database)"
echo "   - NEXT_PUBLIC_SUPABASE_ANON_KEY (new database)"
echo "   - SUPABASE_SERVICE_ROLE_KEY (new database)"
echo "   - PAYSTACK_SECRET_KEY (from doculet-fresh)"
echo "   - MONO_SECRET_KEY (from doculet-fresh)"
echo "   - DOJAH_APP_ID (from doculet-fresh)"
echo "   - DOJAH_SECRET_KEY (from doculet-fresh)"
echo ""
echo "🔐 Remember: .env.local is gitignored and contains sensitive data!"

