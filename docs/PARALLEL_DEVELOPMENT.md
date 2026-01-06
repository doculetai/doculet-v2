# Parallel Development Setup with Git Worktrees

## Overview

This document outlines how to use 3 git worktrees with Claude Code to develop Sprint 1 features in parallel while maintaining uniformity and zero errors.

---

## Step 1: Create Git Worktrees

```bash
cd /Users/goldmay/projects/doculet-v2

# Create worktrees for parallel development
git worktree add ../doculet-v2-domain feature/sprint1-domain
git worktree add ../doculet-v2-infra feature/sprint1-infrastructure
git worktree add ../doculet-v2-interface feature/sprint1-interface
```

---

## Step 2: Terminal Setup

### Terminal 1: Domain & Application Layer
```bash
cd /Users/goldmay/projects/doculet-v2-domain
claude
```

### Terminal 2: Infrastructure Layer
```bash
cd /Users/goldmay/projects/doculet-v2-infra
claude
```

### Terminal 3: Interface Layer (UI + API Routes)
```bash
cd /Users/goldmay/projects/doculet-v2-interface
claude
```

---

## Step 3: Merge Strategy

After completion:
```bash
cd /Users/goldmay/projects/doculet-v2
git merge feature/sprint1-domain --no-ff
git merge feature/sprint1-infrastructure --no-ff
git merge feature/sprint1-interface --no-ff
```

---

## Shared Conventions (All Terminals Must Follow)

### File Naming
- Aggregates: `{name}.ts` (e.g., `auth-session.ts`)
- Value Objects: `{name}.ts` (e.g., `password.ts`)
- Commands: `{verb}-{noun}.ts` (e.g., `login-user.ts`)
- Queries: `get-{noun}.ts` (e.g., `get-active-sessions.ts`)
- Events: `{context}-events.ts` (e.g., `auth-events.ts`)
- Components: PascalCase `{Name}.tsx` (e.g., `LoginForm.tsx`)

### Import Aliases
- `@/domain/*` - Domain layer
- `@/application/*` - Application layer
- `@/infrastructure/*` - Infrastructure layer
- `@/interface/*` - Interface layer
- `@/lib/*` - Shared utilities

### Error Handling
- Always use `Result<T, E>` pattern from `@/domain/shared/types`
- Never throw exceptions in domain/application layers
- Use typed errors extending base error classes

### TypeScript
- Strict mode enabled
- No `any` types (use `unknown` if needed)
- All functions must have explicit return types
- All props must be typed with interfaces

### Testing
- Unit tests alongside source files: `{name}.test.ts`
- Use Vitest
- Minimum 80% coverage for domain logic
