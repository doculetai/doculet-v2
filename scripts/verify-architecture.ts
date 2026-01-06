#!/usr/bin/env npx tsx
/**
 * Architecture Verification Script
 *
 * Verifies that the codebase follows DDD and Clean Architecture principles:
 * 1. Domain layer has no external dependencies
 * 2. Application layer doesn't import from infrastructure
 * 3. Bounded context boundaries are respected
 */

import * as fs from 'fs'
import * as path from 'path'
import { glob } from 'glob'

interface ArchitectureRule {
  name: string
  sourcePattern: string
  forbiddenImports: RegExp[]
  allowedImports?: RegExp[]
  severity: 'error' | 'warning'
}

interface Violation {
  file: string
  line: number
  content: string
  rule: string
  severity: 'error' | 'warning'
}

const SRC_DIR = path.join(process.cwd(), 'src')

const ARCHITECTURE_RULES: ArchitectureRule[] = [
  // Domain layer rules
  {
    name: 'Domain must not import from Infrastructure',
    sourcePattern: 'domain/**/*.ts',
    forbiddenImports: [
      /from\s+['"]@\/infrastructure/,
      /from\s+['"]\.\.\/\.\.\/infrastructure/,
    ],
    severity: 'error'
  },
  {
    name: 'Domain must not import from Application',
    sourcePattern: 'domain/**/*.ts',
    forbiddenImports: [
      /from\s+['"]@\/application/,
      /from\s+['"]\.\.\/\.\.\/application/,
    ],
    severity: 'error'
  },
  {
    name: 'Domain must not import from Interface',
    sourcePattern: 'domain/**/*.ts',
    forbiddenImports: [
      /from\s+['"]@\/interface/,
      /from\s+['"]@\/app\//,
    ],
    severity: 'error'
  },
  {
    name: 'Domain must not use framework imports',
    sourcePattern: 'domain/**/*.ts',
    forbiddenImports: [
      /from\s+['"]next/,
      /from\s+['"]react/,
      /from\s+['"]@supabase/,
      /from\s+['"]supabase/,
    ],
    severity: 'error'
  },

  // Application layer rules
  {
    name: 'Application must not import from Infrastructure',
    sourcePattern: 'application/**/*.ts',
    forbiddenImports: [
      /from\s+['"]@\/infrastructure/,
    ],
    allowedImports: [
      // Allow type-only imports for DI setup (will be removed later)
      /from\s+['"]@\/infrastructure\/di/,
    ],
    severity: 'error'
  },
  {
    name: 'Application must not import from Interface/App',
    sourcePattern: 'application/**/*.ts',
    forbiddenImports: [
      /from\s+['"]@\/interface/,
      /from\s+['"]@\/app\//,
    ],
    severity: 'error'
  },

  // Coordinator-specific rules
  {
    name: 'Coordinators should not use console.log',
    sourcePattern: 'application/coordinators/**/*.ts',
    forbiddenImports: [
      /console\.(log|info|warn|error|debug)\(/,
    ],
    severity: 'warning'
  },

  // Saga-specific rules
  {
    name: 'Sagas should not use console.log',
    sourcePattern: 'application/sagas/**/*.ts',
    forbiddenImports: [
      /console\.(log|info|warn|error|debug)\(/,
    ],
    severity: 'warning'
  },

  // Cross-context rules
  {
    name: 'Payment context should not directly import from Verification',
    sourcePattern: 'domain/payment/**/*.ts',
    forbiddenImports: [
      /from\s+['"]@\/domain\/verification\/aggregates/,
      /from\s+['"]@\/domain\/verification\/entities/,
    ],
    allowedImports: [
      /from\s+['"]@\/domain\/verification\/value-objects/,
    ],
    severity: 'warning'
  },
  {
    name: 'Verification context should not directly import from Document aggregates',
    sourcePattern: 'domain/verification/**/*.ts',
    forbiddenImports: [
      /from\s+['"]@\/domain\/document\/aggregates/,
    ],
    allowedImports: [
      /from\s+['"]@\/domain\/document\/value-objects/,
    ],
    severity: 'warning'
  },
]

async function findFiles(pattern: string): Promise<string[]> {
  const files = await glob(pattern, {
    cwd: SRC_DIR,
    ignore: ['**/*.test.ts', '**/*.spec.ts', '**/node_modules/**', '**/__tests__/**']
  })
  return files.map(f => path.join(SRC_DIR, f))
}

function checkFile(filePath: string, content: string, rule: ArchitectureRule): Violation[] {
  const violations: Violation[] = []
  const lines = content.split('\n')
  const relativePath = path.relative(SRC_DIR, filePath)

  lines.forEach((line, index) => {
    for (const pattern of rule.forbiddenImports) {
      if (pattern.test(line)) {
        // Check if it's in allowed imports
        const isAllowed = rule.allowedImports?.some(allowed => allowed.test(line))
        if (!isAllowed) {
          violations.push({
            file: relativePath,
            line: index + 1,
            content: line.trim(),
            rule: rule.name,
            severity: rule.severity
          })
        }
      }
    }
  })

  return violations
}

async function verifyRule(rule: ArchitectureRule): Promise<Violation[]> {
  const files = await findFiles(rule.sourcePattern)
  const violations: Violation[] = []

  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8')
      violations.push(...checkFile(filePath, content, rule))
    } catch (error) {
      console.error(`Error reading ${filePath}:`, error)
    }
  }

  return violations
}

function printReport(violations: Violation[]): void {
  const errors = violations.filter(v => v.severity === 'error')
  const warnings = violations.filter(v => v.severity === 'warning')

  console.log('\n========================================')
  console.log('ARCHITECTURE VERIFICATION REPORT')
  console.log('========================================\n')

  if (errors.length > 0) {
    console.log(`ERRORS (${errors.length}):\n`)

    // Group by rule
    const byRule = new Map<string, Violation[]>()
    for (const v of errors) {
      const existing = byRule.get(v.rule) || []
      existing.push(v)
      byRule.set(v.rule, existing)
    }

    for (const [rule, ruleViolations] of byRule) {
      console.log(`  ${rule}:`)
      ruleViolations.forEach(v => {
        console.log(`    - ${v.file}:${v.line}`)
        console.log(`      ${v.content}`)
      })
      console.log()
    }
  }

  if (warnings.length > 0) {
    console.log(`WARNINGS (${warnings.length}):\n`)

    const byRule = new Map<string, Violation[]>()
    for (const v of warnings) {
      const existing = byRule.get(v.rule) || []
      existing.push(v)
      byRule.set(v.rule, existing)
    }

    for (const [rule, ruleViolations] of byRule) {
      console.log(`  ${rule}:`)
      const shown = ruleViolations.slice(0, 5)
      shown.forEach(v => {
        console.log(`    - ${v.file}:${v.line}`)
      })
      if (ruleViolations.length > 5) {
        console.log(`    ... and ${ruleViolations.length - 5} more`)
      }
      console.log()
    }
  }

  console.log('========================================')
  console.log('SUMMARY')
  console.log('========================================')
  console.log(`Total Errors:   ${errors.length}`)
  console.log(`Total Warnings: ${warnings.length}`)
  console.log()

  if (errors.length === 0 && warnings.length === 0) {
    console.log('Architecture verification PASSED!')
  } else if (errors.length === 0) {
    console.log('Architecture verification PASSED with warnings.')
  } else {
    console.log('Architecture verification FAILED.')
  }
}

async function main() {
  const args = process.argv.slice(2)
  const strict = args.includes('--strict')
  const json = args.includes('--json')

  console.log('Running Architecture Verification...\n')

  const allViolations: Violation[] = []

  for (const rule of ARCHITECTURE_RULES) {
    process.stdout.write(`Checking: ${rule.name}... `)
    const violations = await verifyRule(rule)
    allViolations.push(...violations)
    console.log(violations.length === 0 ? 'OK' : `${violations.length} violation(s)`)
  }

  if (json) {
    console.log(JSON.stringify(allViolations, null, 2))
  } else {
    printReport(allViolations)
  }

  // Exit with error if errors found
  const errors = allViolations.filter(v => v.severity === 'error')
  const warnings = allViolations.filter(v => v.severity === 'warning')

  if (errors.length > 0) {
    process.exit(1)
  }

  if (strict && warnings.length > 0) {
    process.exit(1)
  }
}

main().catch(console.error)
