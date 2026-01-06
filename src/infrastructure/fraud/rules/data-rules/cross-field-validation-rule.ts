/**
 * Cross-Field Validation Rule
 *
 * Validates data consistency across document fields:
 * - Related fields match (e.g., name variations)
 * - Name consistency across documents
 * - Date relationships are logical
 * - Numeric calculations are correct
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
} from '../rule-interface'

/**
 * Configuration for cross-field validation
 */
interface CrossFieldValidationConfig {
  /** Name similarity threshold (0-1) */
  nameSimilarityThreshold: number
  /** Confidence for name mismatch */
  nameMismatchConfidence: number
  /** Confidence for calculation errors */
  calculationErrorConfidence: number
  /** Allow minor calculation differences (for rounding) */
  calculationTolerance: number
  /** Check currency consistency */
  checkCurrencyConsistency: boolean
}

const DEFAULT_CONFIG: CrossFieldValidationConfig = {
  nameSimilarityThreshold: 0.7,
  nameMismatchConfidence: 65,
  calculationErrorConfidence: 75,
  calculationTolerance: 0.01, // 1 cent/kobo tolerance
  checkCurrencyConsistency: true,
}

/**
 * Field validation result
 */
interface ValidationResult {
  valid: boolean
  issue?: string
  confidence: number
  details?: Record<string, unknown>
}

/**
 * Cross-field validation rule
 */
export class CrossFieldValidationRule extends BaseFraudRule {
  readonly name = 'cross_field_validation'
  readonly description =
    'Validates data consistency across document fields including names, dates, and calculations'
  readonly weight = 0.6
  readonly category: FraudRuleCategory = 'data'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'documentData', 'documentType']

  private config: CrossFieldValidationConfig

  constructor(config: Partial<CrossFieldValidationConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { documentData, documentType } = context

    if (!documentData || Object.keys(documentData).length === 0) {
      return this.createNonTriggeredResult('data_inconsistency')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = { documentType }

    // Run document-type specific validations
    let validationResults: ValidationResult[] = []

    switch (documentType) {
      case 'bank_statement':
        validationResults = this.validateBankStatement(documentData)
        break
      case 'payslip':
        validationResults = this.validatePayslip(documentData)
        break
      case 'transcript':
        validationResults = this.validateTranscript(documentData)
        break
      case 'id_document':
        validationResults = this.validateIdDocument(documentData)
        break
      default:
        // Generic validations
        validationResults = this.validateGenericDocument(documentData)
    }

    // Process validation results
    for (const result of validationResults) {
      if (!result.valid && result.issue) {
        findings.push(result.issue)
        maxConfidence = Math.max(maxConfidence, result.confidence)
        if (result.details) {
          evidence[result.issue.replace(/\s+/g, '_').toLowerCase()] = result.details
        }
      }
    }

    // Check name consistency across fields
    const nameValidation = this.validateNameConsistency(documentData)
    if (!nameValidation.valid && nameValidation.issue) {
      findings.push(nameValidation.issue)
      maxConfidence = Math.max(maxConfidence, nameValidation.confidence)
      evidence.nameInconsistency = nameValidation.details
    }

    // Check currency consistency
    if (this.config.checkCurrencyConsistency) {
      const currencyValidation = this.validateCurrencyConsistency(documentData)
      if (!currencyValidation.valid && currencyValidation.issue) {
        findings.push(currencyValidation.issue)
        maxConfidence = Math.max(maxConfidence, currencyValidation.confidence)
        evidence.currencyInconsistency = currencyValidation.details
      }
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('data_inconsistency')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 80) severity = 'critical'
    else if (maxConfidence >= 60) severity = 'high'
    else if (maxConfidence >= 40) severity = 'medium'

    return this.createTriggeredResult('data_inconsistency', maxConfidence, {
      description: `Cross-field validation issues: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Consistent data across all document fields',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 55,
    })
  }

  /**
   * Validate bank statement specific fields
   */
  private validateBankStatement(data: Record<string, unknown>): ValidationResult[] {
    const results: ValidationResult[] = []

    // Check opening balance + credits - debits = closing balance
    const openingBalance = this.extractNumber(data['openingBalance'])
    const closingBalance = this.extractNumber(data['closingBalance'])
    const totalCredits = this.extractNumber(data['totalCredits'])
    const totalDebits = this.extractNumber(data['totalDebits'])

    if (
      openingBalance !== null &&
      closingBalance !== null &&
      totalCredits !== null &&
      totalDebits !== null
    ) {
      const expectedClosing = openingBalance + totalCredits - totalDebits
      const difference = Math.abs(expectedClosing - closingBalance)

      if (difference > this.config.calculationTolerance) {
        results.push({
          valid: false,
          issue: 'Balance calculation mismatch',
          confidence: this.config.calculationErrorConfidence,
          details: {
            openingBalance,
            totalCredits,
            totalDebits,
            expectedClosing,
            actualClosing: closingBalance,
            difference,
          },
        })
      }
    }

    // Check transaction totals
    const transactions = data['transactions'] as Array<{ type: string; amount: number }> | undefined
    if (transactions && Array.isArray(transactions)) {
      const calculatedCredits = transactions
        .filter((t) => t.type === 'credit')
        .reduce((sum, t) => sum + (this.extractNumber(t.amount) || 0), 0)

      const calculatedDebits = transactions
        .filter((t) => t.type === 'debit')
        .reduce((sum, t) => sum + (this.extractNumber(t.amount) || 0), 0)

      if (totalCredits !== null && Math.abs(calculatedCredits - totalCredits) > this.config.calculationTolerance) {
        results.push({
          valid: false,
          issue: 'Credit total mismatch',
          confidence: 60,
          details: {
            calculated: calculatedCredits,
            stated: totalCredits,
          },
        })
      }

      if (totalDebits !== null && Math.abs(calculatedDebits - totalDebits) > this.config.calculationTolerance) {
        results.push({
          valid: false,
          issue: 'Debit total mismatch',
          confidence: 60,
          details: {
            calculated: calculatedDebits,
            stated: totalDebits,
          },
        })
      }
    }

    return results
  }

  /**
   * Validate payslip specific fields
   */
  private validatePayslip(data: Record<string, unknown>): ValidationResult[] {
    const results: ValidationResult[] = []

    // Check basic salary + allowances - deductions = net pay
    const basicSalary = this.extractNumber(data['basicSalary'])
    const grossPay = this.extractNumber(data['grossPay'])
    const netPay = this.extractNumber(data['netPay'])

    const allowances = data['allowances'] as Array<{ amount: number }> | undefined
    const deductions = data['deductions'] as Array<{ amount: number }> | undefined

    const totalAllowances = allowances?.reduce((sum, a) => sum + (this.extractNumber(a.amount) || 0), 0) || 0
    const totalDeductions = deductions?.reduce((sum, d) => sum + (this.extractNumber(d.amount) || 0), 0) || 0

    // Check gross = basic + allowances
    if (basicSalary !== null && grossPay !== null) {
      const expectedGross = basicSalary + totalAllowances
      if (Math.abs(expectedGross - grossPay) > this.config.calculationTolerance) {
        results.push({
          valid: false,
          issue: 'Gross pay calculation mismatch',
          confidence: this.config.calculationErrorConfidence,
          details: {
            basicSalary,
            totalAllowances,
            expectedGross,
            actualGross: grossPay,
          },
        })
      }
    }

    // Check net = gross - deductions
    if (grossPay !== null && netPay !== null) {
      const expectedNet = grossPay - totalDeductions
      if (Math.abs(expectedNet - netPay) > this.config.calculationTolerance) {
        results.push({
          valid: false,
          issue: 'Net pay calculation mismatch',
          confidence: this.config.calculationErrorConfidence,
          details: {
            grossPay,
            totalDeductions,
            expectedNet,
            actualNet: netPay,
          },
        })
      }
    }

    // Net should not exceed gross
    if (grossPay !== null && netPay !== null && netPay > grossPay) {
      results.push({
        valid: false,
        issue: 'Net pay exceeds gross pay',
        confidence: 85,
        details: { grossPay, netPay },
      })
    }

    return results
  }

  /**
   * Validate transcript specific fields
   */
  private validateTranscript(data: Record<string, unknown>): ValidationResult[] {
    const results: ValidationResult[] = []

    const gpa = this.extractNumber(data['gpa'])
    const cgpa = this.extractNumber(data['cgpa'])
    const courses = data['courses'] as Array<{ credits?: number; grade?: string; score?: number }> | undefined
    const totalCredits = this.extractNumber(data['totalCredits'])

    // GPA should be reasonable (0-4 or 0-5)
    if (gpa !== null && (gpa < 0 || gpa > 5)) {
      results.push({
        valid: false,
        issue: `Invalid GPA value: ${gpa}`,
        confidence: 80,
        details: { gpa },
      })
    }

    if (cgpa !== null && (cgpa < 0 || cgpa > 5)) {
      results.push({
        valid: false,
        issue: `Invalid CGPA value: ${cgpa}`,
        confidence: 80,
        details: { cgpa },
      })
    }

    // Check total credits calculation
    if (courses && Array.isArray(courses) && totalCredits !== null) {
      const calculatedCredits = courses.reduce((sum, c) => sum + (this.extractNumber(c.credits) || 0), 0)
      if (Math.abs(calculatedCredits - totalCredits) > 0) {
        results.push({
          valid: false,
          issue: 'Total credits mismatch',
          confidence: 55,
          details: {
            calculated: calculatedCredits,
            stated: totalCredits,
          },
        })
      }
    }

    // Check grade consistency with scores
    if (courses && Array.isArray(courses)) {
      for (const course of courses) {
        if (course.grade && course.score !== undefined) {
          const expectedGrade = this.scoreToGrade(course.score)
          if (expectedGrade && course.grade !== expectedGrade) {
            results.push({
              valid: false,
              issue: `Grade/score mismatch for course`,
              confidence: 50,
              details: {
                score: course.score,
                expectedGrade,
                actualGrade: course.grade,
              },
            })
            break // Only report first mismatch to avoid noise
          }
        }
      }
    }

    return results
  }

  /**
   * Validate ID document specific fields
   */
  private validateIdDocument(data: Record<string, unknown>): ValidationResult[] {
    const results: ValidationResult[] = []

    const firstName = this.extractString(data['firstName'])
    const lastName = this.extractString(data['lastName'])
    const fullName = this.extractString(data['fullName'])
    const dateOfBirth = this.extractString(data['dateOfBirth'])

    // Check name parts match full name
    if (firstName && lastName && fullName) {
      const actualFullName = fullName.toLowerCase().replace(/\s+/g, ' ')

      if (!actualFullName.includes(firstName.toLowerCase()) || !actualFullName.includes(lastName.toLowerCase())) {
        results.push({
          valid: false,
          issue: 'Full name does not contain first/last name',
          confidence: this.config.nameMismatchConfidence,
          details: { firstName, lastName, fullName },
        })
      }
    }

    // Check date of birth is reasonable (age 0-120)
    if (dateOfBirth) {
      const dob = new Date(dateOfBirth)
      if (!isNaN(dob.getTime())) {
        const age = this.calculateAge(dob)
        if (age < 0 || age > 120) {
          results.push({
            valid: false,
            issue: `Invalid date of birth (age: ${age})`,
            confidence: 85,
            details: { dateOfBirth, calculatedAge: age },
          })
        }
      }
    }

    // Check issue date is before expiry date
    const issueDate = this.extractString(data['issueDate'])
    const expiryDate = this.extractString(data['expiryDate'])
    if (issueDate && expiryDate) {
      const issue = new Date(issueDate)
      const expiry = new Date(expiryDate)
      if (!isNaN(issue.getTime()) && !isNaN(expiry.getTime()) && issue >= expiry) {
        results.push({
          valid: false,
          issue: 'Issue date is after or equal to expiry date',
          confidence: 90,
          details: { issueDate, expiryDate },
        })
      }
    }

    return results
  }

  /**
   * Generic document validation
   */
  private validateGenericDocument(data: Record<string, unknown>): ValidationResult[] {
    const results: ValidationResult[] = []

    // Check for obviously invalid values
    for (const [key, value] of Object.entries(data)) {
      // Check for negative amounts where not expected
      if (key.toLowerCase().includes('amount') || key.toLowerCase().includes('total')) {
        const num = this.extractNumber(value)
        if (num !== null && num < 0) {
          results.push({
            valid: false,
            issue: `Negative value for ${key}`,
            confidence: 45,
            details: { field: key, value: num },
          })
        }
      }
    }

    return results
  }

  /**
   * Validate name consistency across fields
   */
  private validateNameConsistency(data: Record<string, unknown>): ValidationResult {
    const nameFields = ['name', 'fullName', 'studentName', 'employeeName', 'accountName']
    const names: string[] = []

    for (const field of nameFields) {
      const value = this.extractString(data[field])
      if (value) {
        names.push(value)
      }
    }

    if (names.length < 2) {
      return { valid: true, confidence: 0 }
    }

    // Compare all names pairwise
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const similarity = this.nameSimilarity(names[i]!, names[j]!)
        if (similarity < this.config.nameSimilarityThreshold) {
          return {
            valid: false,
            issue: 'Name fields do not match',
            confidence: this.config.nameMismatchConfidence,
            details: {
              names,
              similarity,
            },
          }
        }
      }
    }

    return { valid: true, confidence: 0 }
  }

  /**
   * Validate currency consistency
   */
  private validateCurrencyConsistency(data: Record<string, unknown>): ValidationResult {
    const currencies: string[] = []

    const extractCurrency = (value: unknown): string | null => {
      if (typeof value === 'object' && value !== null && 'currency' in value) {
        return (value as { currency: string }).currency
      }
      return null
    }

    for (const value of Object.values(data)) {
      const currency = extractCurrency(value)
      if (currency) {
        currencies.push(currency)
      }
    }

    const uniqueCurrencies = Array.from(new Set(currencies))
    if (uniqueCurrencies.length > 1) {
      return {
        valid: false,
        issue: 'Multiple currencies in document',
        confidence: 50,
        details: { currencies: uniqueCurrencies },
      }
    }

    return { valid: true, confidence: 0 }
  }

  /**
   * Extract number from various formats
   */
  private extractNumber(value: unknown): number | null {
    if (typeof value === 'number') return value
    if (typeof value === 'object' && value !== null && 'amount' in value) {
      return this.extractNumber((value as { amount: unknown }).amount)
    }
    if (typeof value === 'string') {
      const cleaned = value.replace(/[,\s]/g, '')
      const num = parseFloat(cleaned)
      return isNaN(num) ? null : num
    }
    return null
  }

  /**
   * Extract string from value
   */
  private extractString(value: unknown): string | null {
    if (typeof value === 'string') return value
    if (value === null || value === undefined) return null
    return String(value)
  }

  /**
   * Calculate similarity between two names
   */
  private nameSimilarity(name1: string, name2: string): number {
    const n1 = name1.toLowerCase().replace(/[^a-z\s]/g, '').trim()
    const n2 = name2.toLowerCase().replace(/[^a-z\s]/g, '').trim()

    if (n1 === n2) return 1

    // Check if one contains the other
    if (n1.includes(n2) || n2.includes(n1)) return 0.9

    // Use Levenshtein distance for partial matching
    const distance = this.levenshteinDistance(n1, n2)
    const maxLen = Math.max(n1.length, n2.length)
    return 1 - distance / maxLen
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  private levenshteinDistance(s1: string, s2: string): number {
    const m = s1.length
    const n = s2.length
    const dp: number[][] = Array(m + 1)
      .fill(null)
      .map(() => Array(n + 1).fill(0))

    for (let i = 0; i <= m; i++) dp[i]![0] = i
    for (let j = 0; j <= n; j++) dp[0]![j] = j

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (s1[i - 1] === s2[j - 1]) {
          dp[i]![j] = dp[i - 1]![j - 1]!
        } else {
          dp[i]![j] = Math.min(dp[i - 1]![j]!, dp[i]![j - 1]!, dp[i - 1]![j - 1]!) + 1
        }
      }
    }

    return dp[m]![n]!
  }

  /**
   * Calculate age from date of birth
   */
  private calculateAge(dob: Date): number {
    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const monthDiff = today.getMonth() - dob.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--
    }
    return age
  }

  /**
   * Convert score to grade (simplified grading scale)
   */
  private scoreToGrade(score: number): string | null {
    if (score >= 70) return 'A'
    if (score >= 60) return 'B'
    if (score >= 50) return 'C'
    if (score >= 45) return 'D'
    if (score >= 40) return 'E'
    return 'F'
  }
}
