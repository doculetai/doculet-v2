# Manual Testing Guide for Auth Components

> **Purpose**: Step-by-step manual testing guide for all authentication features  
> **Last Updated**: January 2026

---

## Quick Start

### Prerequisites

1. **Development Server Running**
   ```bash
   npm run dev
   ```

2. **Test User Accounts** (create in Supabase dashboard or via signup)
   - Student: `student@test.com` / `TestPassword123!`
   - Sponsor: `sponsor@test.com` / `TestPassword123!`
   - University: `university@test.com` / `TestPassword123!`
   - User with TOTP: `totp@test.com` / `TestPassword123!` (2FA enabled)

3. **Browser DevTools Open**
   - Network tab for API calls
   - Console for errors
   - Application tab for cookies/storage

---

## Test Scenarios

### 1. Login Flow

#### 1.1 Email/Password Login

**Steps:**
1. Navigate to `http://localhost:3000/auth/login`
2. Enter email: `student@test.com`
3. Enter password: `TestPassword123!`
4. Click "Sign in"

**Expected:**
- ✅ Redirects to `/student` dashboard
- ✅ User menu shows email
- ✅ No error messages
- ✅ Session cookie set

**Check Network:**
- `POST /api/v2/auth/login` returns 200
- Response contains `user` and `session` data

---

#### 1.2 Invalid Credentials

**Steps:**
1. Navigate to `/auth/login`
2. Enter email: `wrong@example.com`
3. Enter password: `wrongpassword`
4. Click "Sign in"

**Expected:**
- ✅ Error message: "The email or password you entered is incorrect."
- ✅ Stays on login page
- ✅ Form fields remain filled
- ✅ No redirect

---

#### 1.3 Empty Fields Validation

**Steps:**
1. Navigate to `/auth/login`
2. Leave fields empty
3. Click "Sign in"

**Expected:**
- ✅ Validation errors appear
- ✅ "Email is required" message
- ✅ "Password is required" message
- ✅ Submit button disabled or shows errors

---

#### 1.4 Remember Me

**Steps:**
1. Navigate to `/auth/login`
2. Enter credentials
3. Check "Remember me"
4. Click "Sign in"
5. Close browser
6. Reopen and navigate to `/student`

**Expected:**
- ✅ Session persists after browser close
- ✅ User remains logged in
- ✅ Session cookie has extended expiry

---

### 2. Signup Flow

#### 2.1 Student Signup

**Steps:**
1. Navigate to `/auth/signup`
2. Fill form:
   - Email: `newstudent@test.com`
   - Password: `NewPassword123!`
   - Confirm Password: `NewPassword123!`
   - First Name: `John`
   - Last Name: `Doe`
   - Role: Select "Student"
3. Check "I agree to terms"
4. Click "Create account"

**Expected:**
- ✅ Success message: "Account created successfully"
- ✅ Redirects to email verification page
- ✅ Email sent (check Supabase Auth emails)
- ✅ Password strength meter shows "Strong"

**Check Network:**
- `POST /api/v2/auth/signup` returns 200
- Response contains user data

---

#### 2.2 Password Strength Validation

**Steps:**
1. Navigate to `/auth/signup`
2. Enter weak password: `123`
3. Observe password strength meter

**Expected:**
- ✅ Meter shows "Very Weak" or "Weak"
- ✅ Requirements list shows missing criteria
- ✅ Submit button disabled or shows warning

**Test Strong Password:**
- Password: `StrongPass123!@#`
- ✅ Meter shows "Strong"
- ✅ All requirements met

---

#### 2.3 Email Already Exists

**Steps:**
1. Navigate to `/auth/signup`
2. Use existing email: `student@test.com`
3. Fill rest of form
4. Click "Create account"

**Expected:**
- ✅ Error: "An account with this email already exists"
- ✅ Stays on signup page
- ✅ Form fields remain filled

---

### 3. Password Reset Flow

#### 3.1 Request Password Reset

**Steps:**
1. Navigate to `/auth/forgot-password`
2. Enter email: `student@test.com`
3. Click "Send reset link"

**Expected:**
- ✅ Success message: "If an account with this email exists, a password reset link has been sent."
- ✅ Generic message (prevents email enumeration)
- ✅ Email sent (check Supabase Auth emails)

**Check Network:**
- `POST /api/v2/auth/password-reset` returns 200

---

#### 3.2 Reset Password with Token

**Steps:**
1. Get reset token from email (or Supabase dashboard)
2. Navigate to `/auth/reset-password?token=RESET_TOKEN`
3. Enter new password: `NewPassword123!`
4. Confirm password: `NewPassword123!`
5. Click "Reset password"

**Expected:**
- ✅ Success message
- ✅ Redirects to login page after 3 seconds
- ✅ Can login with new password

**Check Network:**
- `POST /api/v2/auth/password-reset/confirm` returns 200

---

#### 3.3 Expired Reset Token

**Steps:**
1. Use expired token (older than 1 hour)
2. Navigate to `/auth/reset-password?token=EXPIRED_TOKEN`
3. Try to reset password

**Expected:**
- ✅ Error: "This password reset link has expired"
- ✅ "Request new link" button visible
- ✅ Cannot proceed with reset

---

### 4. TOTP (2FA) Setup

#### 4.1 Setup TOTP

**Steps:**
1. Login as user
2. Navigate to `/student/settings` (or wherever TOTP setup is)
3. Click "Enable 2FA" or "Setup TOTP"
4. Modal opens with QR code
5. Scan QR code with authenticator app (Google Authenticator, Authy, etc.)
6. Enter 6-digit code from app
7. Click "Verify"

**Expected:**
- ✅ QR code displays correctly
- ✅ Secret key shown for manual entry
- ✅ Verification succeeds
- ✅ Backup codes displayed
- ✅ Can download backup codes
- ✅ TOTP enabled for account

**Check Network:**
- `POST /api/v2/auth/totp/setup` returns QR code and backup codes
- `POST /api/v2/auth/totp/verify` with `isSetupVerification: true` succeeds

---

#### 4.2 Login with TOTP

**Steps:**
1. Login with email/password for user with TOTP enabled
2. Enter TOTP code from authenticator app
3. Click "Verify"

**Expected:**
- ✅ TOTP prompt appears after password login
- ✅ 6-digit input fields work
- ✅ Can paste code
- ✅ Login succeeds with valid code
- ✅ Redirects to dashboard

**Test Invalid Code:**
- Enter wrong code: `000000`
- ✅ Error: "Invalid code. Please try again."
- ✅ Can retry

---

#### 4.3 Disable TOTP

**Steps:**
1. Login as user with TOTP enabled
2. Navigate to settings
3. Click "Disable 2FA"
4. Enter password
5. Confirm

**Expected:**
- ✅ Password prompt appears
- ✅ TOTP disabled on success
- ✅ Can login without TOTP after disabling

**Check Network:**
- `POST /api/v2/auth/totp/disable` requires password
- Returns success on valid password

---

### 5. Magic Link Login

#### 5.1 Request Magic Link

**Steps:**
1. Navigate to `/auth/login`
2. Click "Use magic link" or similar
3. Enter email: `student@test.com`
4. Click "Send magic link"

**Expected:**
- ✅ Success message: "Check your email"
- ✅ Email sent with magic link
- ✅ Link expires in 15 minutes

**Check Network:**
- `POST /api/v2/auth/magic-link` returns 200

---

#### 5.2 Verify Magic Link

**Steps:**
1. Click magic link from email
2. Or navigate to `/auth/magic-link/verify?token=TOKEN`

**Expected:**
- ✅ Automatically logs in
- ✅ Redirects to appropriate dashboard
- ✅ Session established

---

### 6. Google OAuth Login

#### 6.1 Initiate Google OAuth

**Steps:**
1. Navigate to `/auth/login`
2. Click "Sign in with Google"
3. Complete Google OAuth flow

**Expected:**
- ✅ Redirects to Google OAuth consent page
- ✅ After consent, redirects back to app
- ✅ User logged in
- ✅ Redirects to dashboard based on role

**Check Network:**
- `GET /api/v2/auth/google` redirects to Google
- `GET /api/v2/auth/google/callback` handles callback

---

### 7. Session Management

#### 7.1 View All Sessions

**Steps:**
1. Login as user
2. Navigate to settings or sessions page
3. View sessions list

**Expected:**
- ✅ All active sessions displayed
- ✅ Current session marked
- ✅ Device info shown (browser, OS, IP)
- ✅ Last activity time shown
- ✅ Location shown (if available)

**Check Network:**
- `GET /api/v2/auth/sessions` returns session list

---

#### 7.2 Revoke Specific Session

**Steps:**
1. View sessions list
2. Click "Revoke" on a session (not current)
3. Confirm in dialog

**Expected:**
- ✅ Confirmation dialog appears
- ✅ Session removed from list
- ✅ Cannot use that session anymore

**Check Network:**
- `DELETE /api/v2/auth/sessions/[id]` returns success

---

#### 7.3 Revoke All Other Sessions

**Steps:**
1. View sessions list
2. Click "Revoke all other sessions"
3. Confirm

**Expected:**
- ✅ Confirmation dialog appears
- ✅ All other sessions removed
- ✅ Current session remains active
- ✅ Success message shows count

**Check Network:**
- `DELETE /api/v2/auth/sessions` returns success with count

---

### 8. Error Handling

#### 8.1 Network Errors

**Steps:**
1. Open DevTools → Network tab
2. Set to "Offline"
3. Try to login

**Expected:**
- ✅ Error message: "Network error" or similar
- ✅ User-friendly error displayed
- ✅ Form remains usable

---

#### 8.2 Rate Limiting

**Steps:**
1. Attempt login 6+ times with wrong password
2. Observe behavior

**Expected:**
- ✅ After 5 attempts, shows rate limit error
- ✅ "Too many attempts. Please try again in 15 minutes."
- ✅ Login disabled temporarily

---

## Test Checklist

### Quick Smoke Test (5 minutes)

- [ ] Login with valid credentials
- [ ] Signup new user
- [ ] Request password reset
- [ ] View sessions list
- [ ] Logout

### Full Test Suite (30 minutes)

- [ ] All login methods (email/password, magic link, Google)
- [ ] All signup roles (student, sponsor, university)
- [ ] Password reset flow
- [ ] TOTP setup and login
- [ ] Session management
- [ ] Error handling
- [ ] Validation errors
- [ ] Loading states
- [ ] Responsive design (mobile/tablet)

---

## Common Issues

### Issue: "Cannot find module '@/lib/supabase/server'"

**Solution:** Ensure dev server is running and dependencies installed.

### Issue: OAuth redirect fails

**Solution:** Check Google OAuth credentials in environment variables.

### Issue: TOTP code always invalid

**Solution:** Ensure system clock is synchronized (TOTP is time-based).

### Issue: Session not persisting

**Solution:** Check cookie settings and SameSite attributes.

---

## Screenshots

Take screenshots of:
- Login page
- Signup page
- TOTP setup modal
- Sessions list
- Error states
- Success states

Save to: `docs/screenshots/auth/`

---

## Notes

- All test users should be in test/staging environment
- Never use production credentials
- Reset test data between test runs if needed
- Check Supabase Auth logs for email delivery
- Use browser DevTools to inspect API calls

---

## Related Documentation

- [API Routes Documentation](./API_V2_AUTH_ROUTES.md)
- [Component Patterns](./COMPONENT_PATTERNS.md)
- [Validation Checklist](./prompts/AUTH_COMPONENTS_VALIDATION_CHECKLIST.md)


