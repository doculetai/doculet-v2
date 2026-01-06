#!/usr/bin/env npx tsx
/**
 * DDD & Clean Architecture Migration Script
 *
 * This script automates import path updates for the refactoring:
 * 1. Consolidates UserId imports to shared kernel
 * 2. Identifies eventBus direct imports for manual refactoring
 * 3. Reports architecture violations
 */

import * as fs from 'fs'
import * as path from 'path'
import { glob } from 'glob'

interface MigrationRule {
  pattern: RegExp
  replacement: string | ((match: string) => string)
  description: string
}

interface Violation {
  file: string
  line: number
  content: string
  rule: string
}

const SRC_DIR = path.join(process.cwd(), 'src')

// Migration rules for automatic replacement
const MIGRATION_RULES: MigrationRule[] = [
  {
    pattern: /from\s+['"]@\/domain\/user\/value-objects\/user-id['"]/g,
    replacement: "from '@/domain/shared/value-objects/user-id'",
    description: 'UserId: user context -> shared kernel'
  },
  {
    pattern: /from\s+['"]@\/domain\/user\/value-objects['"](?!\/)/g,
    replacement: (match) => {
      // Need to handle cases where UserId is imported from the barrel
      return match // Keep as-is, manual review needed
    },
    description: 'UserId barrel import (manual review needed)'
  }
]

// Violation detection patterns
const VIOLATION_PATTERNS = [
  {
    pattern: /import\s+.*from\s+['"]@\/infrastructure/,
    contexts: ['src/domain', 'src/application'],
    rule: 'Domain/Application importing from Infrastructure'
  },
  {
    pattern: /import\s+.*eventBus.*from\s+['"]@\/infrastructure\/events/,
    contexts: ['src/application'],
    rule: 'Direct eventBus import (should use DI)'
  },
  {
    pattern: /console\.(log|info|warn|error|debug)/,
    contexts: ['src/application/coordinators', 'src/application/sagas'],
    rule: 'Console logging (should use ILogger)'
  }
]

async function findTypeScriptFiles(): Promise<string[]> {
  const files = await glob('**/*.ts', {
    cwd: SRC_DIR,
    ignore: ['**/*.test.ts', '**/*.spec.ts', '**/node_modules/**', '**/__tests__/**']
  })
  return files.map(f => path.join(SRC_DIR, f))
}

function applyMigrations(filePath: string, content: string): { newContent: string; changes: string[] } {
  let newContent = content
  const changes: string[] = []

  for (const rule of MIGRATION_RULES) {
    const matches = content.match(rule.pattern)
    if (matches) {
      if (typeof rule.replacement === 'string') {
        newContent = newContent.replace(rule.pattern, rule.replacement)
        changes.push(`${rule.description}: ${matches.length} occurrence(s)`)
      }
    }
  }

  return { newContent, changes }
}

function detectViolations(filePath: string, content: string): Violation[] {
  const violations: Violation[] = []
  const relativePath = path.relative(SRC_DIR, filePath)
  const lines = content.split('\n')

  for (const { pattern, contexts, rule } of VIOLATION_PATTERNS) {
    // Check if file is in a context that should be checked
    const shouldCheck = contexts.some(ctx => relativePath.startsWith(ctx.replace('src/', '')))
    if (!shouldCheck) continue

    lines.forEach((line, index) => {
      if (pattern.test(line)) {
        violations.push({
          file: relativePath,
          line: index + 1,
          content: line.trim(),
          rule
        })
      }
    })
  }

  return violations
}

async function main() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const checkOnly = args.includes('--check')
  const verbose = args.includes('--verbose')

  console.log('DDD & Clean Architecture Migration Script')
  console.log('=========================================\n')

  if (dryRun) console.log('Mode: DRY RUN (no files will be modified)\n')
  if (checkOnly) console.log('Mode: CHECK ONLY (detecting violations)\n')

  const files = await findTypeScriptFiles()
  console.log(`Found ${files.length} TypeScript files to process\n`)

  let totalChanges = 0
  const allViolations: Violation[] = []
  const fileChanges: Map<string, string[]> = new Map()

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf-8')
    const relativePath = path.relative(SRC_DIR, filePath)

    // Detect violations
    const violations = detectViolations(filePath, content)
    allViolations.push(...violations)

    if (!checkOnly) {
      // Apply migrations
      const { newContent, changes } = applyMigrations(filePath, content)

      if (changes.length > 0) {
        fileChanges.set(relativePath, changes)
        totalChanges += changes.length

        if (!dryRun) {
          fs.writeFileSync(filePath, newContent, 'utf-8')
        }

        if (verbose) {
          console.log(`\n${relativePath}:`)
          changes.forEach(c => console.log(`  - ${c}`))
        }
      }
    }
  }

  // Summary
  console.log('\n--- MIGRATION SUMMARY ---\n')

  if (!checkOnly) {
    console.log(`Files modified: ${fileChanges.size}`)
    console.log(`Total changes: ${totalChanges}`)

    if (fileChanges.size > 0 && !verbose) {
      console.log('\nFiles with changes:')
      for (const [file, changes] of fileChanges) {
        console.log(`  ${file}: ${changes.length} change(s)`)
      }
    }
  }

  console.log('\n--- VIOLATIONS DETECTED ---\n')

  if (allViolations.length === 0) {
    console.log('No architecture violations detected!')
  } else {
    // Group by rule
    const byRule = new Map<string, Violation[]>()
    for (const v of allViolations) {
      const existing = byRule.get(v.rule) || []
      existing.push(v)
      byRule.set(v.rule, existing)
    }

    for (const [rule, violations] of byRule) {
      console.log(`\n${rule} (${violations.length} occurrences):`)
      violations.slice(0, 10).forEach(v => {
        console.log(`  ${v.file}:${v.line}`)
        if (verbose) console.log(`    ${v.content}`)
      })
      if (violations.length > 10) {
        console.log(`  ... and ${violations.length - 10} more`)
      }
    }

    console.log(`\nTotal violations: ${allViolations.length}`)
  }

  // Exit with error if violations found in check mode
  if (checkOnly && allViolations.length > 0) {
    process.exit(1)
  }
}

main().catch(console.error)
