# Environment Variables Setup Guide

This guide helps you set up environment variables for doculet-v2, pulling integration keys from doculet-fresh while using the new Supabase database setup.

## Quick Setup

Run the automated setup script:

```bash
./scripts/setup-env.sh
```

This script will:
1. Extract PayStack, Mono, and Dojah variables from doculet-fresh
2. Preserve your existing Supabase variables (new database)
3. Create/update `.env.local` with all required variables

## Manual Setup

If you prefer to set up manually, create `.env.local` in the project root with the following:

### Required Variables

#### Supabase (NEW DATABASE - doculet-v2)
```env
NEXT_PUBLIC_SUPABASE_URL="https://lkbomwzfkuigafgxwyvg.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key-here"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key-here"
```

#### PayStack (from doculet-fresh)
```env
PAYSTACK_SECRET_KEY="sk_test_e436e76627dbee42d4608bb4a3defcf5c11b476a"
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY="pk_test_eb74eed370c595cef1eefeae04c2777992108707"
PAYSTACK_PUBLIC_KEY="pk_test_eb74eed370c595cef1eefeae04c2777992108707"
PAYSTACK_WEBHOOK_SECRET=""  # Set this from PayStack dashboard
PAYSTACK_BASE_URL="https://api.paystack.co"
```

#### Mono (from doculet-fresh)
```env
MONO_SECRET_KEY="test_sk_ftxq8a4zbo9or9dh3ec6"
MONO_PUBLIC_KEY="test_pk_ipeixnn5jj8crbjxzfmn"
NEXT_PUBLIC_MONO_PUBLIC_KEY="test_pk_ipeixnn5jj8crbjxzfmn"
MONO_BASE_URL="https://api.withmono.com"
```

#### Dojah (from doculet-fresh)
```env
DOJAH_APP_ID="68c321112d929f5ac9ad9d62"
DOJAH_SECRET_KEY="test_sk_aV2g2bihRs2QQ0LLTiCUZNxza"
DOJAH_PUBLIC_KEY=""  # Optional
NEXT_PUBLIC_DOJAH_APP_ID="68c321112d929f5ac9ad9d62"
NEXT_PUBLIC_DOJAH_PUBLIC_KEY=""  # Optional
DOJAH_BASE_URL="https://sandbox.dojah.io"
DOJAH_ENV="sandbox"
```

#### Email (from doculet-fresh)
```env
RESEND_API_KEY="re_HCNAsSCW_6nUr1Laq7aZeJ62uyjRayYcY"
FROM_EMAIL="noreply@doculet.dev"
FROM_NAME="Doculet"
REPLY_TO_EMAIL="support@doculet.dev"
```

#### Application
```env
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

#### Inngest (from existing doculet-v2)
```env
INNGEST_EVENT_KEY="hK6Q8w18OoAXUFWljysdHQT7F_a_JfbEtsohqcU6NIUsjaHI2s4mpRZkX_46uIySCJHD22Puk_-TYvHDcMO6ow"
INNGEST_SIGNING_KEY="signkey-prod-dfdb019a24526a73ae3f0f29dc16735347aa6a57a0e6793c95734839662c469d"
USE_EVENT_STORE=true
USE_INNGEST=true
```

#### Vercel Blob Storage (from doculet-fresh)
```env
BLOB_READ_WRITE_TOKEN="vercel_blob_rw_74SKpp3enuoJSFAt_76WmgcPriY1WsIeevSXsy1KZG3Kf66"
```

## Verification

After setting up, verify your environment variables:

```bash
# Check if all required variables are set
npm run typecheck

# Or use the validation function
node -e "require('./src/lib/env/validation.ts').validateEnvironment()"
```

## Important Notes

1. **Supabase Variables**: Use the NEW database credentials from your doculet-v2 Supabase project
2. **Integration Keys**: All PayStack, Mono, and Dojah keys are pulled from doculet-fresh
3. **Security**: `.env.local` is gitignored - never commit it to version control
4. **Production**: For production, set these variables in your hosting platform (Vercel, etc.)

## Troubleshooting

### Missing Variables
If you see warnings about missing variables:
- Check that `.env.local` exists in the project root
- Verify variable names match exactly (case-sensitive)
- Restart your development server after changes

### Integration Not Working
- Verify the keys are correct by checking doculet-fresh
- Ensure `NEXT_PUBLIC_*` variables are set for client-side access
- Check service configuration status in the application logs

## Next Steps

1. ✅ Run `./scripts/setup-env.sh` or manually create `.env.local`
2. ✅ Verify all variables are set correctly
3. ✅ Run database migrations: `supabase migration up`
4. ✅ Start development server: `npm run dev`
5. ✅ Test integrations (PayStack, Mono, Dojah)

