# Google OAuth Logging Guide

## Overview

All Google OAuth operations are now fully logged for debugging and monitoring.

## Log Locations

### 1. Browser Console (Client-Side)
- **When**: Button click
- **Where**: Open DevTools (F12) → Console tab
- **What**: Button click events and navigation

### 2. Server Terminal (Server-Side)
- **When**: OAuth initiation and callback
- **Where**: Terminal running `npm run dev`
- **What**: API route execution, authentication, profile creation/updates

## Log Flow

### Step 1: Button Click
**Location**: Browser Console
```
[INFO] Google sign-in button clicked
{
  redirectTo: "/student",
  disabled: false
}

[INFO] Redirecting to Google OAuth
{
  oauthUrl: "/api/v2/auth/google?redirect_to=/student",
  redirectTo: "/student"
}
```

### Step 2: OAuth Initiation
**Location**: Server Terminal
```
[INFO] Google OAuth initiation requested
{
  method: "GET",
  url: "/api/v2/auth/google?redirect_to=/student",
  redirectTo: "/student"
}

[DEBUG] Initiating OAuth flow
{
  redirectTo: "/student",
  callbackUrl: "http://localhost:3000/api/v2/auth/google/callback?redirect_to=/student"
}

[INFO] Google OAuth URL generated successfully
{
  oauthUrl: "https://accounts.google.com/o/oauth2/v2/auth?...",
  duration: 150
}
```

### Step 3: OAuth Callback
**Location**: Server Terminal
```
[INFO] Google OAuth callback received
{
  method: "GET",
  url: "/api/v2/auth/google/callback?code=...",
  hasCode: true,
  hasError: false,
  redirectTo: "/student"
}

[DEBUG] OAuth code received, proceeding with exchange
{
  codeLength: 128
}

[DEBUG] Exchanging OAuth code for session

[DEBUG] OAuth code exchanged successfully
{
  exchangeDuration: 250,
  hasSession: true,
  hasUser: true
}

[INFO] User authenticated via Google OAuth
{
  userId: "user-123",
  email: "user@example.com",
  emailConfirmed: true,
  hasMetadata: true
}

[DEBUG] Extracted Google profile data
{
  hasName: true,
  hasAvatar: true,
  emailVerified: true,
  metadataKeys: ["full_name", "given_name", "family_name", "picture"]
}

[INFO] Creating new profile for Google OAuth user
{
  email: "user@example.com",
  firstName: "John",
  lastName: "Doe",
  hasAvatar: true
}

[INFO] Profile created successfully
{
  profileId: "profile-123",
  role: "student",
  createDuration: 100
}

[INFO] Google OAuth callback completed successfully
{
  userId: "user-123",
  profileId: "profile-123",
  userRole: "student",
  finalRedirectPath: "/student",
  isNewUser: true,
  totalDuration: 500
}
```

## Troubleshooting

### No logs in browser console?
1. Make sure DevTools Console is open (F12)
2. Check that you're on the login page
3. Verify the button click is working (check Network tab)

### No logs in server terminal?
1. Check that `npm run dev` is running
2. Look for logs with `[INFO]`, `[DEBUG]`, `[ERROR]` prefixes
3. Verify the route is being hit (check Network tab in browser)

### OAuth flow not starting?
**Check for:**
- `[INFO] Google OAuth initiation requested` - Route is being called
- `[ERROR] Failed to initiate Google OAuth` - Check error details
- `[ERROR] Unexpected error initiating Google OAuth` - Check stack trace

### OAuth callback failing?
**Check for:**
- `[INFO] Google OAuth callback received` - Callback is being hit
- `[ERROR] No OAuth code received` - Google didn't return code
- `[ERROR] Failed to exchange OAuth code for session` - Session creation failed
- `[ERROR] Failed to create profile` - Database error

## Common Error Patterns

### Error: "No OAuth code received"
**Cause**: Google OAuth didn't return a code
**Check**: 
- OAuth configuration in Supabase
- Redirect URL matches Supabase settings
- User didn't cancel OAuth flow

### Error: "Failed to exchange OAuth code for session"
**Cause**: Supabase session creation failed
**Check**:
- Supabase credentials are correct
- Network connectivity
- Supabase service status

### Error: "Failed to create profile"
**Cause**: Database insert failed
**Check**:
- Database connection
- Profile table schema
- Unique constraints (email, etc.)

## Filtering Logs

### In Browser Console:
- Filter by: `GoogleSignInButton` or `Google OAuth`
- Look for: `[INFO]` or `[ERROR]` prefixes

### In Server Terminal:
```bash
# Filter for OAuth logs only
grep "Google OAuth" logs.txt

# Filter for errors only
grep "ERROR.*Google" logs.txt

# Filter for specific user
grep "userId.*user-123" logs.txt
```

## Performance Metrics

All logs include duration metrics:
- **OAuth initiation**: Usually < 200ms
- **Code exchange**: Usually < 300ms
- **Profile creation**: Usually < 150ms
- **Total callback**: Usually < 500ms

If durations are significantly higher, check:
- Network latency
- Database performance
- Supabase API response times

