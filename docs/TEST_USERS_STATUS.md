# Test Users Status

## ✅ All Test Users Created with `doculet.dev` Domain

All test users have been successfully created with the `doculet.dev` domain and email verification is disabled.

### Test User Credentials

| Role | Email | Password | Status |
|------|-------|----------|--------|
| **Student** | `test.student@doculet.dev` | `TestPassword123!` | ✅ Active |
| **Sponsor** | `test.sponsor@doculet.dev` | `TestPassword123!` | ✅ Active |
| **University** | `test.university@doculet.dev` | `TestPassword123!` | ✅ Active |
| **Admin** | `test.admin@doculet.dev` | `TestPassword123!` | ✅ Active |
| **Student (TOTP)** | `totp@doculet.dev` | `TestPassword123!` | ✅ Active |

### User Creation Details

- ✅ All users have active profiles in `doculet_v2.profiles`
- ✅ All users have auth accounts in Supabase Auth
- ✅ Email verification is disabled (no email confirmation required)
- ✅ All users have wallets automatically created
- ✅ All users have complete onboarding data

### Notes

- **Partner Role**: The `test.partner@doculet.dev` user cannot be created because the `partner` role is not included in the `profiles_role_check` constraint. This is expected behavior.

### Running Tests

To run persona tests with these users:

```bash
# Run all persona tests in parallel
npm run test:e2e:personas:parallel

# Run individual persona tests
npx playwright test e2e/student/persona.spec.ts
npx playwright test e2e/sponsor/persona.spec.ts
npx playwright test e2e/university/persona.spec.ts
npx playwright test e2e/admin/persona.spec.ts
```

### Recreating Users

If you need to recreate the test users:

```bash
npm run test:create-users
```

This will:
- Check for existing auth users
- Confirm emails for existing users
- Create missing auth users
- Create/update profiles in the database

