# Onboarding Logging Guide

This document describes the comprehensive logging system implemented for the onboarding flow. All actions are logged with structured context to help diagnose issues and track user journeys.

## Log Levels

- **DEBUG**: Detailed diagnostic information (development only)
- **INFO**: General operational messages and successful operations
- **WARN**: Potentially problematic situations that don't prevent operation
- **ERROR**: Error events that might still allow the application to continue

## Logging Locations

### 1. Client-Side Components

#### OnboardingProvider (`src/interface/components/onboarding/OnboardingProvider.tsx`)
- **Initialization**: Logs when provider is initialized with user context
- **Step Completion**: Logs every step completion attempt with:
  - Step ID (frontend and backend mapped)
  - Form data keys
  - API call duration
  - Success/failure status
- **Progress Loading**: Logs when loading progress from server
- **Navigation**: Logs step navigation (next/previous)
- **Skip**: Logs when user skips onboarding
- **Form Updates**: Logs when form data is updated

#### OnboardingWizard (`src/interface/components/onboarding/OnboardingWizard.tsx`)
- **Rendering**: Logs when wizard renders with current step info
- **Step Completion**: Logs when step completion is triggered
- **Skip Confirmation**: Logs when skip is confirmed

#### OnboardingPageClient (`src/app/(dashboard)/onboarding/OnboardingPageClient.tsx`)
- **Mount**: Logs when component mounts with initial data
- **Completion**: Logs when onboarding completes and redirects
- **Skip**: Logs when onboarding is skipped and redirects

### 2. Server-Side Components

#### OnboardingPage (`src/app/(dashboard)/onboarding/page.tsx`)
- **Request**: Logs when page is requested
- **Authentication**: Logs authentication status and duration
- **Profile Loading**: Logs profile data loading
- **Status Loading**: Logs onboarding status API call
- **Data Preparation**: Logs final data prepared for client

### 3. API Routes

#### GET `/api/v2/users/me/onboarding`
- **Request**: Logs incoming request
- **Authentication**: Logs user authentication
- **Query Execution**: Logs query execution and duration
- **Response**: Logs successful response with step count and progress

#### PUT `/api/v2/users/me/onboarding`
- **Request**: Logs incoming request with step and data
- **Validation**: Logs validation results
- **Command Execution**: Logs command execution with duration
- **Status Update**: Logs status query after completion
- **Response**: Logs final response with updated progress

#### POST `/api/v2/users/me/onboarding/skip`
- **Request**: Logs skip request
- **Validation**: Logs validation
- **Command Execution**: Logs skip command execution
- **Response**: Logs skipped steps and completion

#### GET `/api/v2/auth/google/callback`
- **Callback Received**: Logs when callback is received
- **Code Exchange**: Logs OAuth code exchange with duration
- **Profile Extraction**: Logs Google profile data extraction
- **Profile Creation/Update**: Logs profile operations
- **Redirect**: Logs final redirect path

### 4. Command Handlers

#### CompleteOnboardingStepHandler
- **Command Start**: Logs command execution start
- **Validation**: Logs user ID and step validation
- **User Loading**: Logs user loading with duration
- **Domain Operation**: Logs domain operation execution per step type
- **Save**: Logs persistence operation
- **Completion**: Logs successful completion with all metrics

#### SkipOnboardingHandler
- **Command Start**: Logs skip command start
- **Validation**: Logs validation steps
- **User Loading**: Logs user loading
- **State Checks**: Logs state validation
- **Step Skipping**: Logs which steps are being skipped
- **Prerequisites**: Logs email verification and profile updates
- **State Transition**: Logs user state transition to active
- **Save**: Logs persistence
- **Completion**: Logs successful skip with metrics

## Log Context

All logs include structured context:

```typescript
{
  userId: string,           // User ID for tracking
  userRole: string,          // User role (student/sponsor/university)
  stepId?: string,          // Current step ID
  operation: string,        // Operation name
  duration?: number,        // Operation duration in ms
  // ... additional context
}
```

## Example Log Output

### Successful Step Completion

```
[2024-01-05T12:00:00.000Z] [INFO] Starting step completion
{
  timestamp: "2024-01-05T12:00:00.000Z",
  level: "INFO",
  message: "Starting step completion",
  context: {
    userId: "user-123",
    userRole: "student",
    stepId: "profile",
    operation: "completeStep"
  },
  data: {
    stepId: "profile",
    hasData: true,
    dataKeys: ["firstName", "lastName", "phone"],
    currentStep: 0,
    completedSteps: []
  }
}

[2024-01-05T12:00:00.100Z] [INFO] Step completed successfully
{
  timestamp: "2024-01-05T12:00:00.100Z",
  level: "INFO",
  message: "Step completed successfully",
  context: {
    userId: "user-123",
    userRole: "student",
    stepId: "profile",
    operation: "completeStep"
  },
  data: {
    duration: 100,
    responseData: { ... },
    completedSteps: ["profile"]
  }
}
```

### Error Logging

```
[2024-01-05T12:00:00.000Z] [ERROR] Failed to complete step
{
  timestamp: "2024-01-05T12:00:00.000Z",
  level: "ERROR",
  message: "Failed to complete step",
  context: {
    userId: "user-123",
    userRole: "student",
    stepId: "profile",
    operation: "completeStep"
  },
  data: {
    errorName: "Error",
    errorMessage: "Failed to save: Invalid data",
    errorStack: "...",
    stepId: "profile",
    currentStep: 0,
    completedSteps: []
  }
}
```

## Debugging Tips

1. **Filter by User ID**: Search logs for specific `userId` to track a user's journey
2. **Filter by Operation**: Search for `operation: "completeStep"` to see all step completions
3. **Track Duration**: Look for high `duration` values to identify performance issues
4. **Error Patterns**: Search for `level: "ERROR"` to find all failures
5. **Step Mapping**: Check logs for `frontendStep` and `backendStep` to verify mapping

## Browser Console

In development, all client-side logs appear in the browser console with structured format:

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

## Server Logs

Server-side logs appear in the application logs (console, file, or external service):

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

## Common Issues and Log Patterns

### Issue: Step not saving
**Look for:**
- `Failed to persist onboarding progress` - API call failed
- `API call failed` - Check status code and error message
- `Domain operation failed` - Check domain validation errors

### Issue: Progress not loading
**Look for:**
- `Failed to load onboarding status` - API call failed
- `Profile not found` - User profile missing
- `User not authenticated` - Auth session expired

### Issue: Wrong step mapping
**Look for:**
- `Mapped step to backend` - Check frontend/backend mapping
- `Mapped backend steps to frontend` - Check reverse mapping

### Issue: Redirect not working
**Look for:**
- `Onboarding completed, redirecting to dashboard` - Check redirect path
- `All steps completed` - Verify completion logic

## Performance Monitoring

All operations log duration metrics:
- `duration`: Total operation duration
- `commandDuration`: Command execution time
- `saveDuration`: Database save time
- `loadDuration`: Data loading time
- `exchangeDuration`: OAuth code exchange time

Use these to identify performance bottlenecks.

