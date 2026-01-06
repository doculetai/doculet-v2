# Viewing Onboarding Logs

## Quick Start

### Browser Console (Client-Side)
1. Open DevTools (F12 or Cmd+Option+I)
2. Go to Console tab
3. Logs will appear automatically as you use the onboarding flow

### Server Terminal (Server-Side)
1. Check the terminal where `npm run dev` is running
2. All server-side logs appear there

## Log Examples

### Client-Side Log (Browser Console)
```
[2024-01-05T12:00:00.000Z] [INFO] OnboardingProvider initialized
{
  timestamp: "2024-01-05T12:00:00.000Z",
  level: "INFO",
  message: "OnboardingProvider initialized",
  context: {
    userId: "user-123",
    userRole: "student",
    operation: "OnboardingProvider"
  },
  data: {
    userId: "user-123",
    userRole: "student",
    initialCompletedSteps: [],
    initialFormDataKeys: ["firstName", "lastName"]
  }
}
```

### Server-Side Log (Terminal)
```
[2024-01-05T12:00:00.000Z] [INFO] Executing CompleteOnboardingStep command
{
  timestamp: "2024-01-05T12:00:00.000Z",
  level: "INFO",
  message: "Executing CompleteOnboardingStep command",
  context: {
    userId: "user-123",
    operation: "CompleteOnboardingStep",
    step: "complete_profile"
  },
  data: {
    userId: "user-123",
    step: "complete_profile",
    hasData: true,
    dataKeys: ["firstName", "lastName"]
  }
}
```

## Filtering Logs

### In Browser Console
- Use the filter box at the top
- Search for: `OnboardingProvider`, `completeStep`, `ERROR`
- Use console level filter (dropdown) to show only errors/warnings

### In Terminal
- Use `grep` to filter: `npm run dev 2>&1 | grep "ERROR"`
- Or pipe to file: `npm run dev > logs.txt 2>&1`

## Common Log Messages

### Success Messages
- ✅ `OnboardingProvider initialized`
- ✅ `Step completed successfully`
- ✅ `Onboarding step completed successfully`
- ✅ `Onboarding page data prepared`

### Error Messages
- ❌ `Failed to persist onboarding progress`
- ❌ `API call failed`
- ❌ `Failed to complete step`
- ❌ `User not authenticated`
- ❌ `Profile not found`

### Debug Messages
- 🔍 `Mapped step to backend`
- 🔍 `User loaded successfully`
- 🔍 `Domain operation succeeded`
- 🔍 `Navigating to next step`

## Troubleshooting with Logs

1. **Step not saving?**
   - Search for: `Failed to persist onboarding progress`
   - Check: status code, error message, duration

2. **Progress not loading?**
   - Search for: `Failed to load onboarding status`
   - Check: API response status, error details

3. **Wrong step shown?**
   - Search for: `Mapped backend steps to frontend`
   - Check: completedSteps mapping

4. **Redirect not working?**
   - Search for: `Onboarding completed, redirecting`
   - Check: dashboard path, user role

5. **Google data missing?**
   - Search for: `Extracted Google profile data`
   - Check: metadata extraction, profile creation

