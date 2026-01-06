/**
 * Statement Analysis Service Interface
 *
 * Domain-level interface for analyzing bank statement data.
 * Provides income analysis, spending patterns, and recurring transaction detection.
 */

import { Money } from '@/domain/shared/value-objects/money'
import { StatementTransaction } from '../entities/statement-transaction'
import { BankStatement } from '../entities/bank-statement'

/**
 * Income frequency patterns
 */
export type IncomeFrequency = 'weekly' | 'biweekly' | 'monthly' | 'irregular'

/**
 * Transaction frequency patterns
 */
export type TransactionFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly'

/**
 * Income analysis result
 */
export interface IncomeAnalysis {
  /** Total income over the analysis period */
  totalIncome: Money
  /** Income identified as salary/payroll */
  salaryIncome: Money
  /** Non-salary income (freelance, other sources) */
  otherIncome: Money
  /** Detected income frequency pattern */
  incomeFrequency: IncomeFrequency
  /** Average monthly income based on the period */
  averageMonthlyIncome: Money
  /** Income stability score (0-100, higher is more stable) */
  incomeStability: number
}

/**
 * Spending analysis result
 */
export interface SpendingAnalysis {
  /** Total spending over the analysis period */
  totalSpending: Money
  /** Spending broken down by category */
  byCategory: Record<string, Money>
  /** Average monthly spending based on the period */
  averageMonthlySpending: Money
}

/**
 * Recurring transaction pattern
 */
export interface RecurringTransaction {
  /** Pattern identified in transaction narration */
  narrationPattern: string
  /** Detected frequency of occurrence */
  frequency: TransactionFrequency
  /** Average amount of the recurring transaction */
  averageAmount: Money
  /** Whether it's an income (credit) or expense (debit) */
  type: 'credit' | 'debit'
  /** Number of occurrences detected */
  count: number
}

/**
 * Complete statement summary
 */
export interface StatementSummary {
  /** Analysis period */
  period: {
    start: Date
    end: Date
  }
  /** Income analysis results */
  incomeAnalysis: IncomeAnalysis
  /** Spending analysis results */
  spendingAnalysis: SpendingAnalysis
  /** Detected recurring transactions */
  recurringTransactions: RecurringTransaction[]
}

/**
 * Statement Analysis Service Interface
 *
 * Defines the contract for analyzing bank statement data.
 * Implementations can use various algorithms for pattern detection
 * and analysis.
 */
export interface IStatementAnalysisService {
  /**
   * Analyze income patterns from transactions
   *
   * @param transactions - Array of statement transactions to analyze
   * @returns Income analysis results
   */
  analyzeIncome(transactions: StatementTransaction[]): IncomeAnalysis

  /**
   * Analyze spending patterns from transactions
   *
   * @param transactions - Array of statement transactions to analyze
   * @returns Spending analysis results
   */
  analyzeSpending(transactions: StatementTransaction[]): SpendingAnalysis

  /**
   * Detect recurring transaction patterns
   *
   * @param transactions - Array of statement transactions to analyze
   * @returns Array of detected recurring transaction patterns
   */
  detectRecurringTransactions(transactions: StatementTransaction[]): RecurringTransaction[]

  /**
   * Generate a comprehensive statement summary
   *
   * @param statement - Bank statement to analyze
   * @returns Complete statement summary with all analyses
   */
  generateSummary(statement: BankStatement): StatementSummary
}
