/**
 * Log Viewer Utility
 *
 * Helper functions to view and filter logs from browser console
 * Useful for debugging onboarding issues
 */

export interface LogFilter {
  userId?: string
  stepId?: string
  operation?: string
  level?: 'debug' | 'info' | 'warn' | 'error'
  startTime?: Date
  endTime?: Date
}

/**
 * Get all logs from console (if available in development)
 * Note: This only works if logs are stored, which they aren't by default
 * This is a helper for manual log inspection
 */
export function getLogInstructions(): string {
  return `
# How to View Onboarding Logs

## Browser Console (Client-Side Logs)

1. Open Browser DevTools (F12 or Cmd+Option+I)
2. Go to Console tab
3. Filter logs by:
   - Search for: "OnboardingProvider", "completeStep", "OnboardingWizard"
   - Filter by level: Use console filter dropdown
   - Filter by user: Search for userId in log entries

## Server Logs (Terminal)

1. Check the terminal where you ran \`npm run dev\`
2. Look for logs prefixed with:
   - [INFO] - General operations
   - [DEBUG] - Detailed diagnostic info
   - [WARN] - Warnings
   - [ERROR] - Errors

## Log Format

All logs follow this structure:
\`\`\`
[timestamp] [LEVEL] message
{
  timestamp: "ISO string",
  level: "LEVEL",
  message: "message text",
  context: {
    userId: "...",
    userRole: "...",
    stepId: "...",
    operation: "..."
  },
  data: { ... }
}
\`\`\`

## Common Log Patterns

### Successful Step Completion
- Look for: "Step completed successfully"
- Check: duration, completedSteps, responseData

### Failed Step Completion
- Look for: "Failed to complete step" or "API call failed"
- Check: errorMessage, errorStack, status code

### Progress Loading
- Look for: "Loading onboarding progress from server"
- Check: completedSteps, mappedSteps, currentStep

### Navigation
- Look for: "Navigating to next step" or "Navigating to previous step"
- Check: from, to, stepId

## Filtering Tips

### By User ID
\`\`\`javascript
// In browser console, use filter:
// Search: userId: "your-user-id"
\`\`\`

### By Operation
\`\`\`javascript
// Search: operation: "completeStep"
// Search: operation: "loadProgress"
\`\`\`

### By Step
\`\`\`javascript
// Search: stepId: "profile"
// Search: stepId: "kyc_bvn"
\`\`\`

### Errors Only
\`\`\`javascript
// Use console filter: "ERROR"
// Or search: level: "ERROR"
\`\`\`
`
}

/**
 * Log summary for debugging
 */
export function getLogSummary(): {
  clientSide: string[]
  serverSide: string[]
  commonIssues: Record<string, string>
} {
  return {
    clientSide: [
      'OnboardingProvider initialized',
      'Starting step completion',
      'Step completed successfully',
      'Loading onboarding progress from server',
      'Navigating to next step',
      'Navigating to previous step',
      'User skipping onboarding',
      'OnboardingWizard rendered',
      'Step completion triggered',
    ],
    serverSide: [
      'Onboarding page requested',
      'User authenticated',
      'Profile loaded',
      'Onboarding status loaded',
      'Executing CompleteOnboardingStep command',
      'User loaded successfully',
      'Domain operation succeeded',
      'Onboarding step completed successfully',
      'Google OAuth callback received',
      'OAuth code exchanged successfully',
      'Profile created/updated successfully',
    ],
    commonIssues: {
      'Step not saving': 'Look for "Failed to persist onboarding progress" or "API call failed"',
      'Progress not loading': 'Look for "Failed to load onboarding status" or "Profile not found"',
      'Wrong step mapping': 'Look for "Mapped step to backend" to verify mapping',
      'Redirect not working': 'Look for "Onboarding completed, redirecting to dashboard"',
      'Google data not showing': 'Look for "Extracted Google profile data" and "Profile created/updated"',
    },
  }
}

