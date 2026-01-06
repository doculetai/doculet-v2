#!/bin/bash

# Simple Environment Variables Setup Script
# Directly sets known values from doculet-fresh

set -e

ENV_LOCAL_PATH=".env.local"

echo "🚀 Setting up environment variables for doculet-v2..."

# Check if .env.local already exists
if [ -f "$ENV_LOCAL_PATH" ]; then
  echo "⚠️  .env.local already exists. Creating backup..."
  cp "$ENV_LOCAL_PATH" "${ENV_LOCAL_PATH}.backup.$(date +%Y%m%d_%H%M%S)"
fi

# Read existing Supabase variables if they exist
if [ -f "$ENV_LOCAL_PATH" ]; then
  EXISTING_SUPABASE_URL=$(grep "^NEXT_PUBLIC_SUPABASE_URL=" "$ENV_LOCAL_PATH" 2>/dev/null | sed 's/^[^=]*=//' | sed 's/^"//' | sed 's/"$//' || echo "")
  EXISTING_SUPABASE_ANON_KEY=$(grep "^NEXT_PUBLIC_SUPABASE_ANON_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | sed 's/^[^=]*=//' | sed 's/^"//' | sed 's/"$//' || echo "")
  EXISTING_SERVICE_ROLE_KEY=$(grep "^SUPABASE_SERVICE_ROLE_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | sed 's/^[^=]*=//' | sed 's/^"//' | sed 's/"$//' || echo "")
  EXISTING_INNGEST_EVENT_KEY=$(grep "^INNGEST_EVENT_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | sed 's/^[^=]*=//' | sed 's/^"//' | sed 's/"$//' || echo "")
  EXISTING_INNGEST_SIGNING_KEY=$(grep "^INNGEST_SIGNING_KEY=" "$ENV_LOCAL_PATH" 2>/dev/null | sed 's/^[^=]*=//' | sed 's/^"//' | sed 's/"$//' || echo "")
fi

# Use existing values or defaults
NEXT_PUBLIC_SUPABASE_URL="${EXISTING_SUPABASE_URL:-https://lkbomwzfkuigafgxwyvg.supabase.co}"
NEXT_PUBLIC_SUPABASE_ANON_KEY="${EXISTING_SUPABASE_ANON_KEY:-}"
SUPABASE_SERVICE_ROLE_KEY="${EXISTING_SERVICE_ROLE_KEY:-}"
INNGEST_EVENT_KEY="${EXISTING_INNGEST_EVENT_KEY:-hK6Q8w18OoAXUFWljysdHQT7F_a_JfbEtsohqcU6NIUsjaHI2s4mpRZkX_46uIySCJHD22Puk_-TYvHDcMO6ow}"
INNGEST_SIGNING_KEY="${EXISTING_INNGEST_SIGNING_KEY:-signkey-prod-dfdb019a24526a73ae3f0f29dc16735347aa6a57a0e6793c95734839662c469d}"

# Values from doculet-fresh (extracted manually)
PAYSTACK_SECRET_KEY="sk_test_e436e76627dbee42d4608bb4a3defcf5c11b476a"
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY="pk_test_eb74eed370c595cef1eefeae04c2777992108707"
MONO_SECRET_KEY="test_sk_ftxq8a4zbo9or9dh3ec6"
NEXT_PUBLIC_MONO_PUBLIC_KEY="test_pk_ipeixnn5jj8crbjxzfmn"
DOJAH_APP_ID="68c321112d929f5ac9ad9d62"
DOJAH_SECRET_KEY="test_sk_aV2g2bihRs2QQ0LLTiCUZNxza"
RESEND_API_KEY="re_HCNAsSCW_6nUr1Laq7aZeJ62uyjRayYcY"

# Create .env.local file
cat > "$ENV_LOCAL_PATH" << EOF
# =============================================================================
# Doculet V2 Environment Variables
# =============================================================================
# Generated on $(date)
# Integration keys (PayStack, Mono, Dojah) from doculet-fresh
# Supabase variables from new doculet-v2 database setup
# =============================================================================

# =============================================================================
# Supabase Configuration (NEW DATABASE SETUP)
# =============================================================================
NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL}"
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
echo "✅ Variables set:"
echo "   ✓ Supabase (new database): ${NEXT_PUBLIC_SUPABASE_URL:0:30}..."
echo "   ✓ PayStack: ${PAYSTACK_SECRET_KEY:0:20}..."
echo "   ✓ Mono: ${MONO_SECRET_KEY:0:20}..."
echo "   ✓ Dojah: ${DOJAH_APP_ID}"
echo "   ✓ Email: ${RESEND_API_KEY:0:20}..."
echo ""
echo "⚠️  Please verify Supabase variables are correct for your new database!"
echo "🔐 Remember: .env.local is gitignored and contains sensitive data!"

