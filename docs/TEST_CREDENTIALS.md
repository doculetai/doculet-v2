# Test Credentials - Doculet V2

**Purpose:** Quick reference for test user credentials  
**Last Updated:** January 2026

---

## ⚠️ Important Setup Note

The test user creation script requires the `profiles` table to be accessible in the `public` schema. If the table is in `doculet_v2` schema, you may need to:

1. **Run migrations**: `supabase migration up`
2. **Create a view** in public schema pointing to `doculet_v2.profiles`
3. **Or use manual creation** methods below

---

## Test User Accounts

These credentials can be used for manual testing and E2E tests. Create these users in Supabase or via the signup flow.

### Student Account

```
Email:    test.student@example.com
Password: TestPassword123!
Role:     student
Name:     Test Student
```

**Dashboard:** `/student`

---

### Sponsor Account

```
Email:    test.sponsor@example.com
Password: TestPassword123!
Role:     sponsor
Name:     Test Sponsor
```

**Dashboard:** `/sponsor`

---

### University Account

```
Email:    test.university@example.com
Password: TestPassword123!
Role:     university
Name:     Test University Admin
```

**Dashboard:** `/university`

---

### Admin Account

```
Email:    test.admin@example.com
Password: TestPassword123!
Role:     admin
Name:     Test Admin
```

**Dashboard:** `/admin`

**Note:** Admin users cannot be created via the signup API. Must be created manually.

---

### Additional Test Users

#### User with 2FA Enabled

```
Email:    totp@test.com
Password: TestPassword123!
Role:     student
Name:     TOTP Test User
```

**Note:** Enable TOTP 2FA after creating this account.

---

## Environment Variables

You can override these credentials using environment variables:

```bash
# .env.local or .env.test
TEST_STUDENT_EMAIL=test.student@example.com
TEST_STUDENT_PASSWORD=TestPassword123!
TEST_SPONSOR_EMAIL=test.sponsor@example.com
TEST_SPONSOR_PASSWORD=TestPassword123!
TEST_UNIVERSITY_EMAIL=test.university@example.com
TEST_UNIVERSITY_PASSWORD=TestPassword123!
TEST_ADMIN_EMAIL=test.admin@example.com
TEST_ADMIN_PASSWORD=TestPassword123!
```

---

## Creating Test Users

### Option 1: Via Signup Flow (Recommended)

1. Navigate to `http://localhost:3000/signup`
2. Fill in the signup form with the credentials above
3. Select the appropriate role (student, sponsor, or university)
4. Complete email verification (check Supabase dashboard for verification link in development)

**Note:** Admin users cannot be created this way - use Option 2 or 3.

### Option 2: Via Supabase Dashboard

1. Go to Supabase Dashboard → Authentication → Users
2. Click "Add User" → "Create new user"
3. Enter email and password
4. After auth user is created, go to Table Editor → `profiles` table
5. Insert a new row with:
   - `email`: The user's email
   - `role`: `student`, `sponsor`, `university`, or `admin`
   - `first_name`: User's first name
   - `last_name`: User's last name
   - `status`: `active` (for test users)
   - `preferences`: `{"emailNotifications":true,"smsNotifications":false,"marketingEmails":true,"twoFactorEnabled":false}`
   - `onboarding`: `{"emailVerified":true,"profileCompleted":true,"phoneVerified":false,"identityVerified":false,"roleSpecificCompleted":true}`

### Option 3: Via SQL (Supabase SQL Editor)

For admin users or bulk creation:

```sql
-- First create the auth user (get the ID from Supabase Auth)
-- Then insert profile:

INSERT INTO profiles (email, role, first_name, last_name, status, preferences, onboarding)
VALUES (
  'test.admin@example.com',
  'admin',
  'Test',
  'Admin',
  'active',
  '{"emailNotifications":true,"smsNotifications":false,"marketingEmails":true,"twoFactorEnabled":false}'::jsonb,
  '{"emailVerified":true,"profileCompleted":true,"phoneVerified":false,"identityVerified":false,"roleSpecificCompleted":true}'::jsonb
);
```

### Option 4: Automated Script (If Schema is Set Up)

```bash
npm run test:create-users
```

**Requirements:**
- `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`
- `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`
- `profiles` table accessible in `public` schema (or view created)

---

## Quick Login URLs

After creating users, you can test login at:

- **Login Page:** `http://localhost:3000/login`
- **Student Dashboard:** `http://localhost:3000/student`
- **Sponsor Dashboard:** `http://localhost:3000/sponsor`
- **University Dashboard:** `http://localhost:3000/university`
- **Admin Dashboard:** `http://localhost:3000/admin`

---

## Password Requirements

All test passwords follow the application's password requirements:
- Minimum 8 characters
- At least 1 number
- At least 1 special character
- Example: `TestPassword123!`

---

## Security Notes

⚠️ **IMPORTANT:**
- These credentials are for **development and testing only**
- Never use these credentials in production
- Change passwords if credentials are exposed
- Use environment variables for CI/CD pipelines
- Consider using Supabase's test mode for automated tests

---

## E2E Test Usage

These credentials are automatically used by Playwright E2E tests:

```typescript
import { TEST_USERS } from './e2e/fixtures/auth.fixture'

// Get student credentials
const student = TEST_USERS.student
// { email: 'test.student@example.com', password: 'TestPassword123!', ... }
```

---

## Troubleshooting

### User Not Found
- Verify user exists in Supabase Authentication
- Check that email is verified (in development, emails may not send)
- Verify role is set correctly in `profiles` table
- Check that `profiles` table has a row with matching email

### Login Fails
- Check password matches exactly (case-sensitive)
- Verify user account is not suspended (`status` should be `active`)
- Check browser console for error messages
- Verify Supabase connection is working

### Role Not Working
- Check `profiles.role` column in Supabase
- Verify middleware is allowing access
- Check user's `status` field (should be `active` for test users)

### Table Not Found Error
- Ensure migrations have been run: `supabase migration up`
- Check if `profiles` table exists in `public` schema
- If table is in `doculet_v2` schema, create a view:
  ```sql
  CREATE VIEW public.profiles AS SELECT * FROM doculet_v2.profiles;
  ```
- Or use manual creation methods (Option 2 or 3)

---

**See Also:**
- [Manual Testing Guide](./TESTING_AUTH_MANUAL.md)
- [E2E Test Fixtures](../e2e/fixtures/auth.fixture.ts)
