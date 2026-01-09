/**
 * Statement Analysis Service Implementation
 *
 * Implements IStatementAnalysisService for analyzing bank statement data.
 * Provides income analysis, spending pattern detection, and recurring
 * transaction identification.
 */

import { Result } from '@/domain/shared/types'
import { Money, type Currency } from '@/domain/shared/value-objects/money'
import { StatementTransaction, type TransactionCategory } from '@/domain/banking/entities/statement-transaction'
import { BankStatement } from '@/domain/banking/entities/bank-statement'
import type {
  IStatementAnalysisService,
  IncomeAnalysis,
  SpendingAnalysis,
  RecurringTransaction,
  StatementSummary,
  IncomeFrequency,
  TransactionFrequency,
} from '@/domain/banking/services/statement-analysis.interface'

/**
 * Default currency for money calculations
 */
const DEFAULT_CURRENCY: Currency = 'NGN'

/**
 * Salary narration patterns for detection
 */
const SALARY_PATTERNS = [
  /salary/i,
  /payroll/i,
  /wage/i,
  /monthly\s*pay/i,
  /remuneration/i,
  /compensation/i,
  /allowance/i,
  /stipend/i,
]

/**
 * Spending category mappings for categorization
 */
const SPENDING_CATEGORIES: Record<string, RegExp[]> = {
  'Food & Dining': [/restaurant/i, /food/i, /cafe/i, /eatery/i, /kitchen/i, /chicken/i, /pizza/i],
  'Transport': [/uber/i, /bolt/i, /taxi/i, /transport/i, /fuel/i, /petrol/i, /filling/i],
  'Utilities': [/electricity/i, /power/i, /phcn/i, /water/i, /gas/i, /dstv/i, /gotv/i, /internet/i],
  'Shopping': [/shop/i, /store/i, /mall/i, /market/i, /purchase/i, /pos/i],
  'Healthcare': [/hospital/i, /clinic/i, /pharmacy/i, /medical/i, /health/i, /drug/i],
  'Education': [/school/i, /university/i, /college/i, /tuition/i, /education/i, /learning/i],
  'Entertainment': [/cinema/i, /movie/i, /netflix/i, /spotify/i, /game/i, /concert/i],
  'Transfers': [/transfer/i, /trf/i, /nip/i],
  'Bank Fees': [/fee/i, /charge/i, /sms\s*alert/i, /maintenance/i, /stamp\s*duty/i],
  'Other': [],
}

/**
 * Statement Analysis Service
 *
 * Analyzes bank statement data to provide insights on income,
 * spending patterns, and recurring transactions.
 */
export class StatementAnalysisService implements IStatementAnalysisService {
  /**
   * Analyze income patterns from transactions
   */
  analyzeIncome(transactions: StatementTransaction[]): IncomeAnalysis {
    const credits = transactions.filter((t) => t.isCredit)
    const currency = this.getCurrency(transactions)

    // Calculate total income
    const totalIncomeAmount = credits.reduce(
      (sum, t) => sum + t.amount.amountInSmallestUnit,
      0
    )
    const totalIncome = this.createMoney(totalIncomeAmount, currency)

    // Identify salary transactions
    const salaryTransactions = credits.filter((t) => this.isSalaryTransaction(t))
    const salaryIncomeAmount = salaryTransactions.reduce(
      (sum, t) => sum + t.amount.amountInSmallestUnit,
      0
    )
    const salaryIncome = this.createMoney(salaryIncomeAmount, currency)

    // Calculate other income
    const otherIncomeAmount = totalIncomeAmount - salaryIncomeAmount
    const otherIncome = this.createMoney(otherIncomeAmount, currency)

    // Detect income frequency
    const incomeFrequency = this.detectIncomeFrequency(credits)

    // Calculate average monthly income
    const periodMonths = this.calculatePeriodMonths(transactions)
    const avgMonthlyAmount = periodMonths > 0
      ? Math.round(totalIncomeAmount / periodMonths)
      : totalIncomeAmount
    const averageMonthlyIncome = this.createMoney(avgMonthlyAmount, currency)

    // Calculate income stability score
    const incomeStability = this.calculateIncomeStability(credits, periodMonths)

    return {
      totalIncome,
      salaryIncome,
      otherIncome,
      incomeFrequency,
      averageMonthlyIncome,
      incomeStability,
    }
  }

  /**
   * Analyze spending patterns from transactions
   */
  analyzeSpending(transactions: StatementTransaction[]): SpendingAnalysis {
    const debits = transactions.filter((t) => t.isDebit)
    const currency = this.getCurrency(transactions)

    // Calculate total spending
    const totalSpendingAmount = debits.reduce(
      (sum, t) => sum + t.amount.amountInSmallestUnit,
      0
    )
    const totalSpending = this.createMoney(totalSpendingAmount, currency)

    // Categorize spending
    const byCategory = this.categorizeSpending(debits, currency)

    // Calculate average monthly spending
    const periodMonths = this.calculatePeriodMonths(transactions)
    const avgMonthlyAmount = periodMonths > 0
      ? Math.round(totalSpendingAmount / periodMonths)
      : totalSpendingAmount
    const averageMonthlySpending = this.createMoney(avgMonthlyAmount, currency)

    return {
      totalSpending,
      byCategory,
      averageMonthlySpending,
    }
  }

  /**
   * Detect recurring transaction patterns
   */
  detectRecurringTransactions(transactions: StatementTransaction[]): RecurringTransaction[] {
    const currency = this.getCurrency(transactions)
    const patterns = new Map<string, {
      transactions: StatementTransaction[]
      type: 'credit' | 'debit'
    }>()

    // Group transactions by normalized narration pattern
    for (const transaction of transactions) {
      const pattern = this.normalizeNarration(transaction.narration)
      if (!pattern) continue

      const existing = patterns.get(pattern)
      if (existing) {
        existing.transactions.push(transaction)
      } else {
        patterns.set(pattern, {
          transactions: [transaction],
          type: transaction.type,
        })
      }
    }

    // Filter and analyze recurring patterns (minimum 2 occurrences)
    const recurringTransactions: RecurringTransaction[] = []

    for (const [narrationPattern, data] of patterns) {
      if (data.transactions.length < 2) continue

      const avgAmount = Math.round(
        data.transactions.reduce((sum, t) => sum + t.amount.amountInSmallestUnit, 0) /
        data.transactions.length
      )

      const frequency = this.detectTransactionFrequency(data.transactions)
      if (!frequency) continue

      recurringTransactions.push({
        narrationPattern,
        frequency,
        averageAmount: this.createMoney(avgAmount, currency),
        type: data.type,
        count: data.transactions.length,
      })
    }

    // Sort by count (most frequent first)
    return recurringTransactions.sort((a, b) => b.count - a.count)
  }

  /**
   * Generate a comprehensive statement summary
   */
  generateSummary(statement: BankStatement): StatementSummary {
    const transactions = [...statement.transactions]

    return {
      period: {
        start: statement.startDate,
        end: statement.endDate,
      },
      incomeAnalysis: this.analyzeIncome(transactions),
      spendingAnalysis: this.analyzeSpending(transactions),
      recurringTransactions: this.detectRecurringTransactions(transactions),
    }
  }

  // ============ Private Helper Methods ============

  /**
   * Get currency from transactions or use default
   */
  private getCurrency(transactions: StatementTransaction[]): Currency {
    const firstTx = transactions[0]
    if (firstTx) {
      return firstTx.amount.currency
    }
    return DEFAULT_CURRENCY
  }

  /**
   * Create a Money instance safely
   */
  private createMoney(amountInSmallestUnit: number, currency: Currency): Money {
    const result = Money.fromSmallestUnit(amountInSmallestUnit, currency)
    if (Result.isOk(result)) {
      return result.value
    }
    return Money.zero(currency)
  }

  /**
   * Check if a transaction is likely a salary payment
   */
  private isSalaryTransaction(transaction: StatementTransaction): boolean {
    // Check if already categorized as salary
    if (transaction.category === 'salary') return true

    // Check narration against salary patterns
    const narration = transaction.narration.toLowerCase()
    return SALARY_PATTERNS.some((pattern) => pattern.test(narration))
  }

  /**
   * Detect the frequency of income based on transaction patterns
   */
  private detectIncomeFrequency(credits: StatementTransaction[]): IncomeFrequency {
    if (credits.length < 2) return 'irregular'

    // Sort by date
    const sorted = [...credits].sort((a, b) => a.date.getTime() - b.date.getTime())

    // Calculate gaps between transactions in days
    const gaps: number[] = []
    for (let i = 1; i < sorted.length; i++) {
      const current = sorted[i]
      const previous = sorted[i - 1]
      if (!current || !previous) continue
      const gap = Math.round(
        (current.date.getTime() - previous.date.getTime()) /
        (1000 * 60 * 60 * 24)
      )
      gaps.push(gap)
    }

    if (gaps.length === 0) return 'irregular'

    // Calculate average gap
    const avgGap = gaps.reduce((sum, g) => sum + g, 0) / gaps.length

    // Determine frequency based on average gap
    if (avgGap <= 9) return 'weekly' // 5-9 days suggests weekly
    if (avgGap <= 18) return 'biweekly' // 10-18 days suggests biweekly
    if (avgGap <= 35) return 'monthly' // 19-35 days suggests monthly

    return 'irregular'
  }

  /**
   * Calculate income stability score (0-100)
   */
  private calculateIncomeStability(
    credits: StatementTransaction[],
    periodMonths: number
  ): number {
    if (credits.length === 0 || periodMonths === 0) return 0

    // Get significant income transactions (exclude small amounts)
    const amounts = credits.map((t) => t.amount.amountInSmallestUnit)
    const avgAmount = amounts.reduce((sum, a) => sum + a, 0) / amounts.length
    const significantTransactions = credits.filter(
      (t) => t.amount.amountInSmallestUnit >= avgAmount * 0.5
    )

    if (significantTransactions.length === 0) return 0

    // Factor 1: Regularity of income (do they receive income consistently?)
    // Expected income count based on detected frequency
    const expectedCount = periodMonths // Assuming monthly at minimum
    const actualCount = significantTransactions.length
    const regularityScore = Math.min(100, (actualCount / expectedCount) * 100)

    // Factor 2: Amount consistency (are amounts similar?)
    const significantAmounts = significantTransactions.map(
      (t) => t.amount.amountInSmallestUnit
    )
    const meanAmount = significantAmounts.reduce((sum, a) => sum + a, 0) /
      significantAmounts.length
    const variance = significantAmounts.reduce(
      (sum, a) => sum + Math.pow(a - meanAmount, 2),
      0
    ) / significantAmounts.length
    const stdDev = Math.sqrt(variance)
    const coefficientOfVariation = meanAmount > 0 ? stdDev / meanAmount : 1
    // Lower CV = more consistent, convert to score (0-100)
    const consistencyScore = Math.max(0, 100 - coefficientOfVariation * 100)

    // Weighted average of factors
    return Math.round(regularityScore * 0.5 + consistencyScore * 0.5)
  }

  /**
   * Calculate the number of months covered by transactions
   */
  private calculatePeriodMonths(transactions: StatementTransaction[]): number {
    if (transactions.length === 0) return 0

    const dates = transactions.map((t) => t.date.getTime())
    const minDate = new Date(Math.min(...dates))
    const maxDate = new Date(Math.max(...dates))

    const months = (maxDate.getFullYear() - minDate.getFullYear()) * 12 +
      (maxDate.getMonth() - minDate.getMonth()) + 1

    return Math.max(1, months)
  }

  /**
   * Categorize spending transactions
   */
  private categorizeSpending(
    debits: StatementTransaction[],
    currency: Currency
  ): Record<string, Money> {
    const categories: Record<string, number> = {}

    // Initialize all categories
    for (const category of Object.keys(SPENDING_CATEGORIES)) {
      categories[category] = 0
    }

    // Categorize each transaction
    for (const transaction of debits) {
      const category = this.categorizeTransaction(transaction)
      categories[category] = (categories[category] || 0) +
        transaction.amount.amountInSmallestUnit
    }

    // Convert to Money objects
    const result: Record<string, Money> = {}
    for (const [category, amount] of Object.entries(categories)) {
      if (amount > 0) {
        result[category] = this.createMoney(amount, currency)
      }
    }

    return result
  }

  /**
   * Categorize a single transaction based on narration
   */
  private categorizeTransaction(transaction: StatementTransaction): string {
    const narration = transaction.narration.toLowerCase()

    // Use existing category if available and meaningful
    if (transaction.category && transaction.category !== 'other') {
      return this.mapTransactionCategory(transaction.category)
    }

    // Match against spending categories
    for (const [category, patterns] of Object.entries(SPENDING_CATEGORIES)) {
      for (const pattern of patterns) {
        if (pattern.test(narration)) {
          return category
        }
      }
    }

    return 'Other'
  }

  /**
   * Map domain TransactionCategory to display category
   */
  private mapTransactionCategory(category: TransactionCategory): string {
    const categoryMap: Record<TransactionCategory, string> = {
      transfer: 'Transfers',
      payment: 'Other',
      withdrawal: 'Other',
      deposit: 'Other',
      fee: 'Bank Fees',
      interest: 'Other',
      salary: 'Other',
      refund: 'Other',
      purchase: 'Shopping',
      other: 'Other',
    }
    return categoryMap[category] || 'Other'
  }

  /**
   * Normalize transaction narration for pattern matching
   */
  private normalizeNarration(narration: string): string | null {
    // Remove dates, amounts, and reference numbers
    const normalized = narration
      .toLowerCase()
      .replace(/\d{2,4}[-/]\d{2}[-/]\d{2,4}/g, '') // Remove dates
      .replace(/\d{10,}/g, '') // Remove long numbers (refs)
      .replace(/ngn\s*[\d,]+\.?\d*/gi, '') // Remove amounts
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim()

    // Return null if too short or generic
    if (normalized.length < 5) return null

    return normalized
  }

  /**
   * Detect transaction frequency from a list of similar transactions
   */
  private detectTransactionFrequency(
    transactions: StatementTransaction[]
  ): TransactionFrequency | null {
    if (transactions.length < 2) return null

    // Sort by date
    const sorted = [...transactions].sort(
      (a, b) => a.date.getTime() - b.date.getTime()
    )

    // Calculate gaps between transactions in days
    const gaps: number[] = []
    for (let i = 1; i < sorted.length; i++) {
      const current = sorted[i]
      const previous = sorted[i - 1]
      if (!current || !previous) continue
      const gap = Math.round(
        (current.date.getTime() - previous.date.getTime()) /
        (1000 * 60 * 60 * 24)
      )
      gaps.push(gap)
    }

    if (gaps.length === 0) return null

    // Calculate average gap
    const avgGap = gaps.reduce((sum, g) => sum + g, 0) / gaps.length

    // Determine frequency based on average gap with tolerance
    if (avgGap <= 2) return 'daily'
    if (avgGap >= 5 && avgGap <= 10) return 'weekly'
    if (avgGap >= 12 && avgGap <= 18) return 'biweekly'
    if (avgGap >= 25 && avgGap <= 35) return 'monthly'

    return null // Gap doesn't match any common pattern
  }
}

/**
 * Factory function to create a statement analysis service
 */
export function createStatementAnalysisService(): IStatementAnalysisService {
  return new StatementAnalysisService()
}
