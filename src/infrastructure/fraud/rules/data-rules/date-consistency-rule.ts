/**
 * Date Consistency Rule
 *
 * Validates date-related fields in documents:
 * - Document dates are logical
 * - Issue/expiry relationships are valid
 * - No future dates where inappropriate
 * - No too-old documents
 * - Date format consistency
 */

import {
  BaseFraudRule,
  type FraudRuleContext,
  type FraudRuleResult,
  type FraudRuleCategory,
} from '../rule-interface'

/**
 * Configuration for date consistency checks
 */
interface DateConsistencyConfig {
  /** Maximum age of document in days */
  maxDocumentAgeDays: number
  /** Maximum age for certain document types (bank statements, payslips) */
  maxRecentDocumentAgeDays: number
  /** Recent document types that should be fresh */
  recentDocumentTypes: string[]
  /** Confidence for future date detection */
  futureDateConfidence: number
  /** Confidence for expired document */
  expiredDocumentConfidence: number
  /** Confidence for too-old document */
  tooOldDocumentConfidence: number
  /** Allow some grace period for future dates (days) */
  futureDateGraceDays: number
  /** Minimum document age for validity (new documents might be suspicious) */
  minDocumentAgeDays: number
}

const DEFAULT_CONFIG: DateConsistencyConfig = {
  maxDocumentAgeDays: 365 * 5, // 5 years
  maxRecentDocumentAgeDays: 90, // 3 months for recent documents
  recentDocumentTypes: ['bank_statement', 'payslip'],
  futureDateConfidence: 90,
  expiredDocumentConfidence: 70,
  tooOldDocumentConfidence: 55,
  futureDateGraceDays: 1, // Allow 1 day grace for timezone issues
  minDocumentAgeDays: 0,
}

/**
 * Date validation issue
 */
interface DateIssue {
  field: string
  issue: string
  date: string
  confidence: number
  details?: Record<string, unknown>
}

/**
 * Date consistency validation rule
 */
export class DateConsistencyRule extends BaseFraudRule {
  readonly name = 'date_consistency'
  readonly description =
    'Validates date consistency including issue/expiry relationships, future dates, and document age'
  readonly weight = 0.65
  readonly category: FraudRuleCategory = 'data'
  readonly requiredContext: (keyof FraudRuleContext)[] = ['documentId', 'documentData', 'documentType']

  private config: DateConsistencyConfig

  constructor(config: Partial<DateConsistencyConfig> = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  async execute(context: FraudRuleContext): Promise<FraudRuleResult> {
    const { documentData, documentType, metadata } = context

    if (!documentData || Object.keys(documentData).length === 0) {
      return this.createNonTriggeredResult('date_anomaly')
    }

    const findings: string[] = []
    let maxConfidence = 0
    const evidence: Record<string, unknown> = { documentType }
    const issues: DateIssue[] = []

    // Extract all dates from the document
    const dateFields = this.extractDateFields(documentData)

    // Check each date for basic validity
    dateFields.forEach((dateStr, field) => {
      const date = this.parseDate(dateStr)
      if (!date) return

      // Check for future dates
      const futureDateIssue = this.checkFutureDate(field, date, documentType)
      if (futureDateIssue) {
        issues.push(futureDateIssue)
      }

      // Check for too-old dates
      const oldDateIssue = this.checkTooOldDate(field, date, documentType)
      if (oldDateIssue) {
        issues.push(oldDateIssue)
      }
    })

    // Check issue/expiry relationship
    const issueExpiryIssue = this.checkIssueExpiryRelationship(documentData)
    if (issueExpiryIssue) {
      issues.push(issueExpiryIssue)
    }

    // Check period dates (from/to)
    const periodIssue = this.checkPeriodDates(documentData)
    if (periodIssue) {
      issues.push(periodIssue)
    }

    // Document type specific checks
    const typeSpecificIssues = this.runTypeSpecificChecks(documentData, documentType)
    issues.push(...typeSpecificIssues)

    // Check date format consistency
    const formatIssue = this.checkDateFormatConsistency(dateFields)
    if (formatIssue) {
      issues.push(formatIssue)
    }

    // Check document freshness for recent document types
    if (metadata?.uploadedAt && this.config.recentDocumentTypes.includes(documentType)) {
      const freshnessIssue = this.checkDocumentFreshness(documentData, metadata.uploadedAt, documentType)
      if (freshnessIssue) {
        issues.push(freshnessIssue)
      }
    }

    // Process all issues
    for (const issue of issues) {
      findings.push(issue.issue)
      maxConfidence = Math.max(maxConfidence, issue.confidence)
    }

    if (issues.length > 0) {
      evidence.dateIssues = issues
    }

    if (findings.length === 0) {
      return this.createNonTriggeredResult('date_anomaly')
    }

    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (maxConfidence >= 85) severity = 'critical'
    else if (maxConfidence >= 65) severity = 'high'
    else if (maxConfidence >= 45) severity = 'medium'

    return this.createTriggeredResult('date_anomaly', maxConfidence, {
      description: `Date inconsistencies detected: ${findings.join('; ')}`,
      detected: findings.join('; '),
      expected: 'Valid and consistent dates',
      evidence,
      severityRecommendation: severity,
      recommendManualReview: maxConfidence >= 60,
    })
  }

  /**
   * Extract all date-like fields from document data
   */
  private extractDateFields(data: Record<string, unknown>, prefix = ''): Map<string, string> {
    const dates = new Map<string, string>()
    const dateFieldPatterns = [
      'date',
      'Date',
      'issued',
      'expir',
      'valid',
      'birth',
      'from',
      'to',
      'period',
      'graduation',
      'start',
      'end',
    ]

    for (const [key, value] of Object.entries(data)) {
      const fieldPath = prefix ? `${prefix}.${key}` : key

      // Check if this is a date field by name
      const isDateField = dateFieldPatterns.some((pattern) =>
        key.toLowerCase().includes(pattern.toLowerCase())
      )

      if (isDateField && typeof value === 'string') {
        dates.set(fieldPath, value)
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // Recurse into nested objects
        const nestedDates = this.extractDateFields(value as Record<string, unknown>, fieldPath)
        nestedDates.forEach((v, k) => {
          dates.set(k, v)
        })
      } else if (
        typeof value === 'object' &&
        value !== null &&
        ('from' in value || 'to' in value)
      ) {
        // Handle period objects
        const period = value as { from?: string; to?: string }
        if (period.from) dates.set(`${fieldPath}.from`, period.from)
        if (period.to) dates.set(`${fieldPath}.to`, period.to)
      }
    }

    return dates
  }

  /**
   * Parse date string to Date object
   */
  private parseDate(dateStr: string): Date | null {
    if (!dateStr) return null

    // Try standard formats
    const date = new Date(dateStr)
    if (!isNaN(date.getTime())) {
      return date
    }

    // Try common formats
    const formats = [
      // DD/MM/YYYY
      /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/,
      // YYYY-MM-DD
      /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/,
    ]

    for (const format of formats) {
      const match = dateStr.match(format)
      if (match) {
        // Try to construct date
        const parts = match.slice(1).map((n) => parseInt(n, 10))
        if (parts.length === 3) {
          // Determine order based on format
          let year: number, month: number, day: number
          if (parts[0]! > 31) {
            // YYYY-MM-DD
            [year, month, day] = parts as [number, number, number]
          } else {
            // DD/MM/YYYY
            [day, month, year] = parts as [number, number, number]
          }

          const parsed = new Date(year, month - 1, day)
          if (!isNaN(parsed.getTime())) {
            return parsed
          }
        }
      }
    }

    return null
  }

  /**
   * Check if date is in the future
   */
  private checkFutureDate(field: string, date: Date, _documentType: string): DateIssue | null {
    const now = new Date()
    const graceDate = new Date(now.getTime() + this.config.futureDateGraceDays * 24 * 60 * 60 * 1000)

    // Some fields can legitimately be in the future
    const allowedFutureFields = ['expiryDate', 'validUntil', 'expiry']
    const isAllowedFuture = allowedFutureFields.some((f) =>
      field.toLowerCase().includes(f.toLowerCase())
    )

    if (date > graceDate && !isAllowedFuture) {
      return {
        field,
        issue: `Future date detected for ${field}`,
        date: date.toISOString(),
        confidence: this.config.futureDateConfidence,
        details: {
          daysInFuture: Math.ceil((date.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)),
        },
      }
    }

    return null
  }

  /**
   * Check if date is too old
   */
  private checkTooOldDate(field: string, date: Date, documentType: string): DateIssue | null {
    const now = new Date()
    const maxAge = this.config.recentDocumentTypes.includes(documentType)
      ? this.config.maxRecentDocumentAgeDays
      : this.config.maxDocumentAgeDays

    const ageDays = Math.floor((now.getTime() - date.getTime()) / (24 * 60 * 60 * 1000))

    // Skip birth dates - they're expected to be old
    if (field.toLowerCase().includes('birth')) {
      return null
    }

    if (ageDays > maxAge) {
      return {
        field,
        issue: `Document ${field} is too old (${ageDays} days)`,
        date: date.toISOString(),
        confidence: this.config.tooOldDocumentConfidence,
        details: {
          ageDays,
          maxAllowedDays: maxAge,
        },
      }
    }

    return null
  }

  /**
   * Check issue date and expiry date relationship
   */
  private checkIssueExpiryRelationship(data: Record<string, unknown>): DateIssue | null {
    const issueDateStr = this.findDateField(data, ['issueDate', 'issuedAt', 'issued', 'dateIssued'])
    const expiryDateStr = this.findDateField(data, ['expiryDate', 'expiry', 'validUntil', 'expires'])

    if (!issueDateStr || !expiryDateStr) return null

    const issueDate = this.parseDate(issueDateStr)
    const expiryDate = this.parseDate(expiryDateStr)

    if (!issueDate || !expiryDate) return null

    // Issue date should be before expiry date
    if (issueDate >= expiryDate) {
      return {
        field: 'issueDate/expiryDate',
        issue: 'Issue date is on or after expiry date',
        date: issueDateStr,
        confidence: 85,
        details: {
          issueDate: issueDate.toISOString(),
          expiryDate: expiryDate.toISOString(),
        },
      }
    }

    // Check for unrealistic validity period (too short or too long)
    const validityDays = Math.floor(
      (expiryDate.getTime() - issueDate.getTime()) / (24 * 60 * 60 * 1000)
    )

    if (validityDays < 30) {
      return {
        field: 'validity_period',
        issue: `Unusually short validity period: ${validityDays} days`,
        date: issueDateStr,
        confidence: 50,
        details: { validityDays },
      }
    }

    if (validityDays > 365 * 20) {
      // More than 20 years
      return {
        field: 'validity_period',
        issue: `Unusually long validity period: ${validityDays} days`,
        date: issueDateStr,
        confidence: 45,
        details: { validityDays },
      }
    }

    // Check if document is currently expired
    const now = new Date()
    if (expiryDate < now) {
      return {
        field: 'expiryDate',
        issue: 'Document is expired',
        date: expiryDateStr,
        confidence: this.config.expiredDocumentConfidence,
        details: {
          expiryDate: expiryDate.toISOString(),
          daysExpired: Math.floor((now.getTime() - expiryDate.getTime()) / (24 * 60 * 60 * 1000)),
        },
      }
    }

    return null
  }

  /**
   * Check period dates (from/to)
   */
  private checkPeriodDates(data: Record<string, unknown>): DateIssue | null {
    // Look for period objects
    const periodFields = ['statementPeriod', 'payPeriod', 'period']

    for (const fieldName of periodFields) {
      const period = data[fieldName] as { from?: string; to?: string } | undefined
      if (!period) continue

      const fromDate = period.from ? this.parseDate(period.from) : null
      const toDate = period.to ? this.parseDate(period.to) : null

      if (fromDate && toDate && fromDate >= toDate) {
        return {
          field: fieldName,
          issue: `Period start date is on or after end date`,
          date: period.from!,
          confidence: 80,
          details: {
            from: fromDate.toISOString(),
            to: toDate.toISOString(),
          },
        }
      }

      // Check period length for certain document types
      if (fromDate && toDate) {
        const periodDays = Math.floor(
          (toDate.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000)
        )

        // Bank statements are typically monthly
        if (fieldName === 'statementPeriod' && (periodDays < 25 || periodDays > 40)) {
          return {
            field: fieldName,
            issue: `Unusual statement period length: ${periodDays} days`,
            date: period.from!,
            confidence: 35,
            details: { periodDays },
          }
        }
      }
    }

    return null
  }

  /**
   * Run document type specific date checks
   */
  private runTypeSpecificChecks(
    data: Record<string, unknown>,
    documentType: string
  ): DateIssue[] {
    const issues: DateIssue[] = []

    switch (documentType) {
      case 'transcript':
        issues.push(...this.checkTranscriptDates(data))
        break
      case 'id_document':
        issues.push(...this.checkIdDocumentDates(data))
        break
      case 'bank_statement':
        issues.push(...this.checkBankStatementDates(data))
        break
    }

    return issues
  }

  /**
   * Check transcript-specific dates
   */
  private checkTranscriptDates(data: Record<string, unknown>): DateIssue[] {
    const issues: DateIssue[] = []

    const graduationDateStr = this.findDateField(data, ['graduationDate', 'graduation'])
    const issueDateStr = this.findDateField(data, ['issueDate', 'dateIssued'])

    if (graduationDateStr && issueDateStr) {
      const graduation = this.parseDate(graduationDateStr)
      const issue = this.parseDate(issueDateStr)

      if (graduation && issue && issue < graduation) {
        issues.push({
          field: 'graduationDate/issueDate',
          issue: 'Transcript issued before graduation date',
          date: issueDateStr,
          confidence: 75,
          details: {
            graduationDate: graduation.toISOString(),
            issueDate: issue.toISOString(),
          },
        })
      }
    }

    return issues
  }

  /**
   * Check ID document-specific dates
   */
  private checkIdDocumentDates(data: Record<string, unknown>): DateIssue[] {
    const issues: DateIssue[] = []

    const dobStr = this.findDateField(data, ['dateOfBirth', 'dob', 'birthDate'])
    const issueDateStr = this.findDateField(data, ['issueDate', 'dateIssued'])

    if (dobStr && issueDateStr) {
      const dob = this.parseDate(dobStr)
      const issueDate = this.parseDate(issueDateStr)

      if (dob && issueDate) {
        // ID should be issued after birth
        if (issueDate <= dob) {
          issues.push({
            field: 'issueDate/dateOfBirth',
            issue: 'ID issued before or on birth date',
            date: issueDateStr,
            confidence: 95,
          })
        }

        // Check reasonable age at issue (at least 16 for most IDs)
        const ageAtIssue = Math.floor(
          (issueDate.getTime() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000)
        )
        if (ageAtIssue < 0) {
          issues.push({
            field: 'issueDate/dateOfBirth',
            issue: 'ID issued before person was born',
            date: issueDateStr,
            confidence: 95,
            details: { ageAtIssue },
          })
        }
      }
    }

    return issues
  }

  /**
   * Check bank statement-specific dates
   */
  private checkBankStatementDates(data: Record<string, unknown>): DateIssue[] {
    const issues: DateIssue[] = []

    const transactions = data['transactions'] as Array<{ date: string }> | undefined
    if (!transactions || !Array.isArray(transactions)) return issues

    const period = data['statementPeriod'] as { from?: string; to?: string } | undefined
    let periodStart: Date | null = null
    let periodEnd: Date | null = null

    if (period?.from && period?.to) {
      periodStart = this.parseDate(period.from)
      periodEnd = this.parseDate(period.to)
    }

    // Check transaction dates are within period
    if (periodStart && periodEnd) {
      for (const tx of transactions.slice(0, 10)) {
        // Check first 10
        const txDate = this.parseDate(tx.date)
        if (txDate && (txDate < periodStart || txDate > periodEnd)) {
          issues.push({
            field: 'transactions',
            issue: 'Transaction date outside statement period',
            date: tx.date,
            confidence: 65,
            details: {
              transactionDate: txDate.toISOString(),
              periodStart: periodStart.toISOString(),
              periodEnd: periodEnd.toISOString(),
            },
          })
          break // Report only first issue
        }
      }
    }

    // Check transactions are in chronological order
    let prevDate: Date | null = null
    for (const tx of transactions.slice(0, 20)) {
      const txDate = this.parseDate(tx.date)
      if (txDate && prevDate && txDate < prevDate) {
        issues.push({
          field: 'transactions',
          issue: 'Transactions not in chronological order',
          date: tx.date,
          confidence: 50,
        })
        break
      }
      prevDate = txDate
    }

    return issues
  }

  /**
   * Check date format consistency
   */
  private checkDateFormatConsistency(dates: Map<string, string>): DateIssue | null {
    if (dates.size < 2) return null

    const formats: Set<string> = new Set()

    dates.forEach((dateStr) => {
      if (/^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}/.test(dateStr)) {
        formats.add('ISO')
      } else if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(dateStr)) {
        formats.add('US')
      } else if (/^\d{1,2}\-\d{1,2}\-\d{4}/.test(dateStr)) {
        formats.add('EU')
      } else {
        formats.add('text')
      }
    })

    if (formats.size > 2) {
      return {
        field: 'various',
        issue: 'Inconsistent date formats in document',
        date: '',
        confidence: 40,
        details: {
          formatsFound: Array.from(formats),
        },
      }
    }

    return null
  }

  /**
   * Check document freshness for recent document types
   */
  private checkDocumentFreshness(
    data: Record<string, unknown>,
    uploadedAt: Date,
    documentType: string
  ): DateIssue | null {
    // Find the document date
    const documentDateStr = this.findDateField(data, [
      'date',
      'statementDate',
      'payDate',
      'issueDate',
    ])

    if (!documentDateStr) return null

    const documentDate = this.parseDate(documentDateStr)
    if (!documentDate) return null

    const ageDays = Math.floor(
      (uploadedAt.getTime() - documentDate.getTime()) / (24 * 60 * 60 * 1000)
    )

    if (ageDays > this.config.maxRecentDocumentAgeDays) {
      return {
        field: 'documentDate',
        issue: `${documentType} is ${ageDays} days old (max ${this.config.maxRecentDocumentAgeDays} days)`,
        date: documentDateStr,
        confidence: 50,
        details: {
          ageDays,
          maxAllowedDays: this.config.maxRecentDocumentAgeDays,
        },
      }
    }

    return null
  }

  /**
   * Find date field by possible names
   */
  private findDateField(data: Record<string, unknown>, possibleNames: string[]): string | null {
    for (const name of possibleNames) {
      if (data[name] && typeof data[name] === 'string') {
        return data[name] as string
      }
    }
    return null
  }
}
