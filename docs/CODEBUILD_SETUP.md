# AWS CodeBuild Setup for Zero TypeScript & Lint Errors

This guide explains how to configure AWS CodeBuild to enforce zero TypeScript errors and zero lint errors in your CI/CD pipeline.

## Overview

The `buildspec.yml` file in the root directory configures CodeBuild to:
1. Install Node.js 20 and project dependencies
2. Run TypeScript type checking (`npm run typecheck`)
3. Run ESLint linting (`npm run lint`)
4. Fail the build if any errors are found

## Prerequisites

- AWS Account with CodeBuild access
- CodeCommit, GitHub, or Bitbucket repository connected to CodeBuild
- IAM permissions to create CodeBuild projects

## Setup Steps

### 1. Create CodeBuild Project

1. Go to AWS Console → CodeBuild → Create build project
2. Configure the project:

   **Project Configuration:**
   - **Project name**: `doculet-v2-typecheck-lint` (or your preferred name)
   - **Description**: "TypeScript and ESLint validation for zero errors"

   **Source:**
   - **Source provider**: Choose your repository (CodeCommit, GitHub, Bitbucket)
   - **Repository**: Select your repository
   - **Branch**: `main` (or your default branch)
   - **Buildspec**: Use a buildspec file (`buildspec.yml`)

   **Environment:**
   - **Environment image**: Managed image
   - **Operating system**: Ubuntu
   - **Runtime(s)**: Standard
   - **Image**: `aws/codebuild/standard:7.0` (or latest)
   - **Image version**: Latest
   - **Environment type**: Linux
   - **Privileged**: Unchecked (unless needed)
   - **Service role**: Create new service role or use existing

   **Buildspec:**
   - **Buildspec name**: `buildspec.yml` (or leave default if file is in root)

   **Artifacts:**
   - **Type**: No artifacts (or configure if you need build outputs)

### 2. Configure Service Role

The service role needs these permissions:
- `codebuild:CreateReportGroup`
- `codebuild:CreateReport`
- `codebuild:UpdateReport`
- `codebuild:BatchPutTestCases`
- `logs:CreateLogGroup`
- `logs:CreateLogStream`
- `logs:PutLogEvents`
- `s3:GetObject`
- `s3:GetObjectVersion`
- `s3:PutObject`

### 3. Buildspec Configuration

The `buildspec.yml` file is already configured in the root directory. It:

- Uses Node.js 20 (matching your GitHub Actions CI)
- Runs `npm ci` for clean installs
- Runs `npm run typecheck` (which executes `tsc --noEmit`)
- Runs `npm run lint` (which executes `eslint`)
- Fails immediately if any command returns a non-zero exit code

### 4. Test the Build

1. Push a commit to trigger the build (if using webhooks)
2. Or manually start a build from CodeBuild console
3. Monitor the build logs:
   - ✅ Success: "All checks passed successfully!"
   - ❌ Failure: Build will stop at the first error

## How It Works

### TypeScript Check
```bash
npm run typecheck  # Executes: tsc --noEmit
```
- Checks all TypeScript files for type errors
- Uses strict mode configuration from `tsconfig.json`
- Fails on any type error (zero tolerance)

### ESLint Check
```bash
npm run lint  # Executes: eslint
```
- Lints all TypeScript/JavaScript files
- Uses zero-tolerance policy from `eslint.config.mjs`
- All rules set to "error" (not "warn")
- Fails on any lint error

### Build Failure
CodeBuild automatically fails the build if:
- `npm ci` fails (dependency installation issues)
- `npm run typecheck` returns any TypeScript errors
- `npm run lint` returns any ESLint errors

## Integration with CodePipeline (Optional)

If using AWS CodePipeline:

1. Add a CodeBuild action to your pipeline
2. Select the CodeBuild project created above
3. Configure input/output artifacts if needed
4. The pipeline will fail if the build fails

## Environment Variables

If you need to pass environment variables to the build:

1. In CodeBuild project settings → Environment → Additional configuration
2. Add environment variables:
   - `NODE_ENV=production` (if needed)
   - Any other required variables

**Note**: The buildspec already sets:
- `NODE_VERSION=20`
- `NPM_CONFIG_LOGLEVEL=error`

## Monitoring & Notifications

### CloudWatch Logs
- Build logs are automatically sent to CloudWatch
- Log group: `/aws/codebuild/<project-name>`

### SNS Notifications (Optional)
1. Create an SNS topic
2. In CodeBuild project → Notifications
3. Subscribe to build state changes
4. Get notified on build success/failure

## Troubleshooting

### Build Fails Immediately
- Check that `buildspec.yml` is in the root directory
- Verify the file syntax is correct (YAML)
- Check CloudWatch logs for specific error messages

### TypeScript Errors Not Caught
- Verify `tsconfig.json` has strict mode enabled
- Check that `npm run typecheck` works locally
- Ensure all TypeScript files are included in `tsconfig.json`

### ESLint Errors Not Caught
- Verify `eslint.config.mjs` exists and is valid
- Check that `npm run lint` works locally
- Ensure ESLint is properly configured

### Dependencies Not Installing
- Check `package-lock.json` is committed
- Verify network access in CodeBuild environment
- Check npm registry access if using private packages

## Alternative: Include Tests

To also run tests in CodeBuild, modify `buildspec.yml`:

```yaml
build:
  commands:
    - echo "Running ESLint..."
    - npm run lint
    - echo "Running tests..."
    - npm run test:coverage
    - echo "All checks passed!"
```

Or use the existing `ci` script:
```yaml
build:
  commands:
    - npm run ci  # Runs: typecheck && lint && test:coverage
```

## Comparison with GitHub Actions

This CodeBuild configuration mirrors your GitHub Actions workflow:
- Same Node.js version (20)
- Same commands (`npm run typecheck`, `npm run lint`)
- Same zero-tolerance policy

The main difference is the platform (AWS CodeBuild vs GitHub Actions).

