# Environment Variables Quick Start

**Status:** Ready to configure

---

## Current Status

All required environment variables are missing. Let's set them up!

---

## Option 1: Interactive Setup (Recommended)

Run the interactive setup script:

```bash
npm run setup:env
```

This will guide you through setting up all required variables step by step.

---

## Option 2: Manual Setup

### Step 1: Create .env.local file

Copy the template:
```bash
cp .env.local.template .env.local
```

### Step 2: Fill in Required Variables

Edit `.env.local` and set these **required** variables:

```env
# Supabase (REQUIRED)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Application (REQUIRED)
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 3: Get Supabase Credentials

1. Go to your Supabase project dashboard
2. Navigate to Settings → API
3. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret!)

### Step 4: Verify Setup

```bash
npm run check:env
```

You should see all required variables marked as ✅.

---

## Option 3: Use Existing Setup Script

If you have access to doculet-fresh project:

```bash
./scripts/setup-env.sh
```

This will extract keys from doculet-fresh and set up your .env.local.

---

## Next Steps After Setup

1. **Verify environment variables:**
   ```bash
   npm run check:env
   ```

2. **Verify production readiness:**
   ```bash
   npm run verify:production
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

---

## Optional Variables

After setting required variables, you can add optional service keys:

- **PayStack** - For payment processing
- **Dojah** - For identity verification
- **Mono** - For banking integration
- **Resend** - For email sending
- **Inngest** - For background jobs

See `.env.local.template` for all available options.

---

## Production Setup

For production deployment:

1. Set `NODE_ENV=production`
2. Set `NEXT_PUBLIC_APP_URL` to your production domain
3. Use **production** API keys (not test keys)
4. Set all optional variables you're using
5. Configure in your deployment platform (Vercel, AWS, etc.)

**Important:** Never commit `.env.local` to version control!

---

## Troubleshooting

### Variables not being read?
- Make sure file is named `.env.local` (not `.env`)
- Restart your development server after changes
- Check variable names match exactly (case-sensitive)

### Still seeing errors?
- Run `npm run check:env` to see what's missing
- Check `docs/ENVIRONMENT_VARIABLES.md` for complete reference

---

**Ready to start?** Run: `npm run setup:env`

