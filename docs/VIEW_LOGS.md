# How to View Onboarding Logs in Console

## Quick Start

### 1. Open Browser Console
- Navigate to `http://localhost:3000/onboarding`
- Press `F12` (Windows/Linux) or `Cmd+Option+I` (Mac)
- Click the **Console** tab

### 2. View Server Logs
- Check the terminal where `npm run dev` is running
- All API calls and server actions are logged there

## Log Format

All logs follow this structured format:

```javascript
[2024-01-05T12:00:00.000Z] [INFO] Message here
{
  timestamp: "2024-01-05T12:00:00.000Z",
  level: "INFO",
  message: "Message here",
  context: {
    userId: "user-123",
    userRole: "student",
    stepId: "profile",
    operation: "completeStep"
  },
  data: {
    // Additional structured data
  }
}
```

## Filtering Logs

### In Browser Console Filter Box:
- `OnboardingProvider` - All provider initialization logs
- `completeStep` - Step completion attempts
- `ERROR` - Only error messages
- `userId: "your-id"` - Logs for specific user
- `stepId: "profile"` - Logs for specific step

### In Terminal:
If you want to save logs to a file:
```bash
npm run dev > logs.txt 2>&1
```

Then filter:
```bash
grep "ERROR" logs.txt
grep "completeStep" logs.txt
grep "user-123" logs.txt
```

## What Gets Logged

### Client-Side (Browser Console):
1. **OnboardingProvider initialized** - When onboarding starts
2. **Loading onboarding progress from server** - When fetching saved progress
3. **Starting step completion** - When user clicks "Next" or "Complete"
4. **Step completed successfully** - When step is saved
5. **Failed to complete step** - If there's an error
6. **Navigating to next step** - When moving between steps
7. **Onboarding skipped** - When user skips onboarding

### Server-Side (Terminal):
1. **Onboarding page requested** - When page loads
2. **Executing CompleteOnboardingStep command** - When step is saved
3. **Onboarding step completed successfully** - When save succeeds
4. **Google OAuth callback received** - When Google login happens
5. **User profile created/updated** - When profile is saved

## Common Log Patterns

### ✅ Success Flow:
```
[INFO] OnboardingProvider initialized
[INFO] Loading onboarding progress from server
[INFO] Starting step completion
[INFO] Step completed successfully
[INFO] Onboarding step completed successfully
```

### ❌ Error Flow:
```
[INFO] Starting step completion
[ERROR] Failed to complete step
{
  error: "API call failed",
  status: 401,
  message: "User not authenticated"
}
```

### 🔍 Debug Flow:
```
[DEBUG] Loading onboarding progress from server
[DEBUG] Mapped step to backend: profile -> complete_profile
[DEBUG] User loaded successfully
[DEBUG] Domain operation completed
```

## Using the Log Viewer Script

Run this command to see instructions:
```bash
./scripts/view-logs.sh
```

## Pro Tips

1. **Expand Objects**: Click the arrow next to log objects to see full context
2. **Filter by Level**: Use console filter icons to show only errors/warnings
3. **Export Logs**: Right-click on console → "Save as..." to export
4. **Clear Console**: Press `Cmd+K` (Mac) or `Ctrl+L` (Windows) to clear
5. **Preserve Logs**: Check "Preserve log" in console settings to keep logs on navigation

## Troubleshooting

### No logs appearing?
- Make sure you're on the `/onboarding` page
- Check that DevTools Console is open
- Verify the dev server is running

### Can't see server logs?
- Check the terminal where `npm run dev` is running
- Look for logs with `[INFO]`, `[DEBUG]`, `[WARN]`, `[ERROR]` prefixes

### Logs too verbose?
- Use the filter box to narrow down what you're looking for
- Filter by `ERROR` to see only errors
- Filter by specific `operation` or `stepId`

