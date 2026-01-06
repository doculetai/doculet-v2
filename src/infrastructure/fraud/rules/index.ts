/**
 * Fraud Detection Rules
 *
 * Exports all fraud detection rules and provides a rule registry.
 */

// Base interfaces and types
export * from './rule-interface'

// Document Rules
export { ImageManipulationRule } from './document-rules/image-manipulation-rule'
export { TemplateMatchingRule } from './document-rules/template-matching-rule'
export { OCRConfidenceRule } from './document-rules/ocr-confidence-rule'

// Cross-Document Rules
export { DuplicateDetectionRule } from './cross-document-rules/duplicate-detection-rule'
export { PerceptualHashRule } from './cross-document-rules/perceptual-hash-rule'

// Behavioral Rules
export { VelocityCheckRule } from './behavioral-rules/velocity-check-rule'
export { GeographicAnomalyRule } from './behavioral-rules/geographic-anomaly-rule'

// Data Rules
export { CrossFieldValidationRule } from './data-rules/cross-field-validation-rule'
export { DateConsistencyRule } from './data-rules/date-consistency-rule'

import type { FraudRule, FraudRuleContext, FraudRulesExecutionResult } from './rule-interface'
import { ImageManipulationRule } from './document-rules/image-manipulation-rule'
import { TemplateMatchingRule } from './document-rules/template-matching-rule'
import { OCRConfidenceRule } from './document-rules/ocr-confidence-rule'
import { DuplicateDetectionRule } from './cross-document-rules/duplicate-detection-rule'
import { PerceptualHashRule } from './cross-document-rules/perceptual-hash-rule'
import { VelocityCheckRule } from './behavioral-rules/velocity-check-rule'
import { GeographicAnomalyRule } from './behavioral-rules/geographic-anomaly-rule'
import { CrossFieldValidationRule } from './data-rules/cross-field-validation-rule'
import { DateConsistencyRule } from './data-rules/date-consistency-rule'

/**
 * Registry of all available fraud detection rules
 */
export class FraudRuleRegistry {
  private rules: Map<string, FraudRule> = new Map()

  /**
   * Create a registry with default rules
   */
  static createDefault(): FraudRuleRegistry {
    const registry = new FraudRuleRegistry()

    // Register all default rules
    registry.register(new ImageManipulationRule())
    registry.register(new TemplateMatchingRule())
    registry.register(new OCRConfidenceRule())
    registry.register(new DuplicateDetectionRule())
    registry.register(new PerceptualHashRule())
    registry.register(new VelocityCheckRule())
    registry.register(new GeographicAnomalyRule())
    registry.register(new CrossFieldValidationRule())
    registry.register(new DateConsistencyRule())

    return registry
  }

  /**
   * Register a rule
   */
  register(rule: FraudRule): void {
    this.rules.set(rule.name, rule)
  }

  /**
   * Unregister a rule by name
   */
  unregister(name: string): boolean {
    return this.rules.delete(name)
  }

  /**
   * Get a rule by name
   */
  getRule(name: string): FraudRule | undefined {
    return this.rules.get(name)
  }

  /**
   * Get all registered rules
   */
  getAllRules(): FraudRule[] {
    return Array.from(this.rules.values())
  }

  /**
   * Get enabled rules only
   */
  getEnabledRules(): FraudRule[] {
    return this.getAllRules().filter((rule) => rule.enabled)
  }

  /**
   * Enable a rule by name
   */
  enableRule(name: string): boolean {
    const rule = this.rules.get(name)
    if (rule) {
      rule.enabled = true
      return true
    }
    return false
  }

  /**
   * Disable a rule by name
   */
  disableRule(name: string): boolean {
    const rule = this.rules.get(name)
    if (rule) {
      rule.enabled = false
      return true
    }
    return false
  }

  /**
   * Execute all enabled rules against a context
   */
  async executeAll(context: FraudRuleContext): Promise<FraudRulesExecutionResult> {
    const startTime = Date.now()
    const ruleResults: FraudRulesExecutionResult['ruleResults'] = []
    const skippedRules: string[] = []
    const failedRules: FraudRulesExecutionResult['failedRules'] = []

    const enabledRules = this.getEnabledRules()

    // Execute rules in parallel
    const executions = enabledRules.map(async (rule) => {
      const ruleStartTime = Date.now()

      // Check if rule can execute with given context
      if (!rule.canExecute(context)) {
        return { type: 'skipped' as const, rule: rule.name }
      }

      try {
        const result = await rule.execute(context)
        const executionTimeMs = Date.now() - ruleStartTime

        return {
          type: 'success' as const,
          rule: rule.name,
          result,
          executionTimeMs,
          weight: rule.weight,
        }
      } catch (error) {
        return {
          type: 'error' as const,
          rule: rule.name,
          error: error instanceof Error ? error.message : 'Unknown error',
        }
      }
    })

    const results = await Promise.all(executions)

    // Process results
    let triggeredCount = 0
    let totalWeightedScore = 0
    let totalWeight = 0

    for (const execution of results) {
      switch (execution.type) {
        case 'success':
          ruleResults.push({
            rule: execution.rule,
            result: execution.result,
            executionTimeMs: execution.executionTimeMs,
          })

          if (execution.result.triggered) {
            triggeredCount++
            // Weighted contribution to overall score
            const weightedConfidence = execution.result.confidence * execution.weight
            totalWeightedScore += weightedConfidence
            totalWeight += execution.weight
          }
          break

        case 'skipped':
          skippedRules.push(execution.rule)
          break

        case 'error':
          failedRules.push({
            rule: execution.rule,
            error: execution.error,
          })
          break
      }
    }

    // Calculate overall risk score (normalized weighted average of triggered rules)
    const overallRiskScore = totalWeight > 0 ? Math.min(100, totalWeightedScore / totalWeight) : 0

    return {
      ruleResults,
      skippedRules,
      failedRules,
      totalExecutionTimeMs: Date.now() - startTime,
      triggeredCount,
      overallRiskScore,
    }
  }

  /**
   * Get rule summary information
   */
  getRuleSummary(): Array<{
    name: string
    description: string
    category: string
    weight: number
    enabled: boolean
  }> {
    return this.getAllRules().map((rule) => ({
      name: rule.name,
      description: rule.description,
      category: rule.category,
      weight: rule.weight,
      enabled: rule.enabled,
    }))
  }
}

/**
 * Default singleton registry instance
 */
let defaultRegistry: FraudRuleRegistry | null = null

/**
 * Get the default fraud rule registry
 */
export function getDefaultFraudRuleRegistry(): FraudRuleRegistry {
  if (!defaultRegistry) {
    defaultRegistry = FraudRuleRegistry.createDefault()
  }
  return defaultRegistry
}

/**
 * Reset the default registry (mainly for testing)
 */
export function resetDefaultFraudRuleRegistry(): void {
  defaultRegistry = null
}
