/**
 * Analyze Statement Query
 *
 * Analyzes bank statement data to provide income, spending,
 * and recurring transaction insights.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import type { IStatementAnalysisService } from '@/domain/banking/services/statement-analysis.interface'
import type { MoneyDTO } from '../dto'
import { mapMoneyToDTO } from './mappers'

/**
 * Income analysis DTO
 */
export interface IncomeAnalysisDTO {
  totalIncome: MoneyDTO
  salaryIncome: MoneyDTO
  otherIncome: MoneyDTO
  incomeFrequency: 'weekly' | 'biweekly' | 'monthly' | 'irregular'
  averageMonthlyIncome: MoneyDTO
  incomeStability: number
}

/**
 * Spending analysis DTO
 */
export interface SpendingAnalysisDTO {
  totalSpending: MoneyDTO
  byCategory: Record<string, MoneyDTO>
  averageMonthlySpending: MoneyDTO
}

/**
 * Recurring transaction DTO
 */
export interface RecurringTransactionDTO {
  narrationPattern: string
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly'
  averageAmount: MoneyDTO
  type: 'credit' | 'debit'
  count: number
}

/**
 * Complete statement analysis result
 */
export interface StatementAnalysisDTO {
  period: {
    start: string
    end: string
  }
  incomeAnalysis: IncomeAnalysisDTO
  spendingAnalysis: SpendingAnalysisDTO
  recurringTransactions: RecurringTransactionDTO[]
}

/**
 * Query to analyze statement data
 */
export class AnalyzeStatementQuery extends BaseQuery<StatementAnalysisDTO> {
  readonly queryType = 'banking.analyzeStatement'

  constructor(
    /** Bank account ID */
    readonly bankAccountId: string,
    /** User ID for authorization */
    readonly userId: string,
    /** Optional: specific statement ID to analyze */
    readonly statementId?: string,
    /** Optional: start date for date range analysis */
    readonly startDate?: Date,
    /** Optional: end date for date range analysis */
    readonly endDate?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for AnalyzeStatementQuery
 */
export class AnalyzeStatementHandler
  implements IQueryHandler<AnalyzeStatementQuery, StatementAnalysisDTO>
{
  readonly handlesQuery = 'banking.analyzeStatement'

  constructor(
    private readonly repository: IBankAccountRepository,
    private readonly analysisService: IStatementAnalysisService
  ) {}

  async execute(
    query: AnalyzeStatementQuery
  ): Promise<Result<StatementAnalysisDTO, ApplicationError>> {
    // 1. Validate bank account ID
    if (!BankAccountId.isValid(query.bankAccountId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid bank account ID format'
        )
      )
    }

    const bankAccountId = BankAccountId.fromString(query.bankAccountId)

    // 2. Load account
    const accountResult = await this.repository.findById(bankAccountId)
    if (!Result.isOk(accountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Bank account not found: ${query.bankAccountId}`
        )
      )
    }

    const account = accountResult.value

    // 3. Authorization check
    if (account.userId.value !== query.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to analyze statements for this account'
        )
      )
    }

    // 4. Get the statement(s) to analyze
    let statementToAnalyze

    if (query.statementId) {
      // Find specific statement
      statementToAnalyze = account.statements.find(
        (s) => s.id.value === query.statementId
      )
      if (!statementToAnalyze) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.NOT_FOUND,
            `Statement not found: ${query.statementId}`
          )
        )
      }
    } else if (query.startDate && query.endDate) {
      // Find statements in date range and merge transactions
      const statementsInRange = account.getStatementsInRange(
        query.startDate,
        query.endDate
      )
      if (statementsInRange.length === 0) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.NOT_FOUND,
            'No statements found in the specified date range'
          )
        )
      }
      // Use the first statement for analysis but could merge all
      statementToAnalyze = statementsInRange[0]
    } else {
      // Use the most recent statement
      if (account.statements.length === 0) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.NOT_FOUND,
            'No statements available for this account'
          )
        )
      }
      // Get the most recent statement
      const sortedStatements = [...account.statements].sort(
        (a, b) => b.endDate.getTime() - a.endDate.getTime()
      )
      statementToAnalyze = sortedStatements[0]
    }

    // 5. Run analysis
    if (!statementToAnalyze) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          'No statement found to analyze'
        )
      )
    }
    const summary = this.analysisService.generateSummary(statementToAnalyze)

    // 6. Map to DTO
    const dto: StatementAnalysisDTO = {
      period: {
        start: summary.period.start.toISOString(),
        end: summary.period.end.toISOString(),
      },
      incomeAnalysis: {
        totalIncome: mapMoneyToDTO(summary.incomeAnalysis.totalIncome),
        salaryIncome: mapMoneyToDTO(summary.incomeAnalysis.salaryIncome),
        otherIncome: mapMoneyToDTO(summary.incomeAnalysis.otherIncome),
        incomeFrequency: summary.incomeAnalysis.incomeFrequency,
        averageMonthlyIncome: mapMoneyToDTO(summary.incomeAnalysis.averageMonthlyIncome),
        incomeStability: summary.incomeAnalysis.incomeStability,
      },
      spendingAnalysis: {
        totalSpending: mapMoneyToDTO(summary.spendingAnalysis.totalSpending),
        byCategory: Object.fromEntries(
          Object.entries(summary.spendingAnalysis.byCategory).map(
            ([category, money]) => [category, mapMoneyToDTO(money)]
          )
        ),
        averageMonthlySpending: mapMoneyToDTO(
          summary.spendingAnalysis.averageMonthlySpending
        ),
      },
      recurringTransactions: summary.recurringTransactions.map((rt) => ({
        narrationPattern: rt.narrationPattern,
        frequency: rt.frequency,
        averageAmount: mapMoneyToDTO(rt.averageAmount),
        type: rt.type,
        count: rt.count,
      })),
    }

    return Result.ok(dto)
  }
}
