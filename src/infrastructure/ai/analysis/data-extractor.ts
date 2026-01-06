/**
 * DataExtractor
 *
 * Extracts structured data from OCR text based on document type.
 * Uses pattern matching and AI to identify and extract relevant fields.
 */

import type { ExtractedField, DocumentType, OCRResultData } from './types'

/**
 * DataExtractor class for extracting structured data from documents
 */
export class DataExtractor {
  /**
   * Extract fields from OCR result based on document type
   */
  async extractFields(
    ocrResult: OCRResultData,
    documentType: DocumentType
  ): Promise<ExtractedField[]> {
    const text = ocrResult.text
    const fields: ExtractedField[] = []

    // Extract common fields based on document type
    switch (documentType) {
      case 'transcript':
        fields.push(...this.extractTranscriptFields(text))
        break
      case 'bank_statement':
        fields.push(...this.extractBankStatementFields(text))
        break
      case 'employment_letter':
        fields.push(...this.extractEmploymentLetterFields(text))
        break
      case 'certificate':
        fields.push(...this.extractCertificateFields(text))
        break
      case 'payslip':
        fields.push(...this.extractPayslipFields(text))
        break
      case 'id_document':
        fields.push(...this.extractIdDocumentFields(text))
        break
      default:
        fields.push(...this.extractGenericFields(text))
    }

    return fields
  }

  private extractTranscriptFields(text: string): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract student name
    const nameMatch = text.match(/(?:student|name)[:\s]+([A-Za-z\s]+)/i)
    if (nameMatch?.[1]) {
      fields.push({
        name: 'student_name',
        value: nameMatch[1].trim(),
        confidence: 80,
        dataType: 'string',
      })
    }

    // Extract GPA
    const gpaMatch = text.match(/(?:gpa|cgpa)[:\s]*([\d.]+)/i)
    if (gpaMatch?.[1]) {
      fields.push({
        name: 'gpa',
        value: gpaMatch[1],
        confidence: 85,
        dataType: 'number',
      })
    }

    return fields
  }

  private extractBankStatementFields(text: string): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract account number
    const accountMatch = text.match(/(?:account|acct)[:\s#]*(\d{10,})/i)
    if (accountMatch?.[1]) {
      fields.push({
        name: 'account_number',
        value: accountMatch[1],
        confidence: 90,
        dataType: 'string',
      })
    }

    // Extract balance
    const balanceMatch = text.match(/(?:balance|total)[:\s]*[$₦]?([\d,]+\.?\d*)/i)
    if (balanceMatch?.[1]) {
      fields.push({
        name: 'balance',
        value: balanceMatch[1].replace(/,/g, ''),
        confidence: 75,
        dataType: 'currency',
      })
    }

    return fields
  }

  private extractEmploymentLetterFields(text: string): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract employee name
    const employeeMatch = text.match(/(?:employee|mr\.|mrs\.|ms\.)[:\s]+([A-Za-z\s]+)/i)
    if (employeeMatch?.[1]) {
      fields.push({
        name: 'employee_name',
        value: employeeMatch[1].trim(),
        confidence: 80,
        dataType: 'string',
      })
    }

    // Extract position/role
    const positionMatch = text.match(/(?:position|role|title)[:\s]+([A-Za-z\s]+)/i)
    if (positionMatch?.[1]) {
      fields.push({
        name: 'position',
        value: positionMatch[1].trim(),
        confidence: 75,
        dataType: 'string',
      })
    }

    return fields
  }

  private extractCertificateFields(text: string): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract name
    const nameMatch = text.match(/(?:certif(?:y|ied)|awarded to)[:\s]+([A-Za-z\s]+)/i)
    if (nameMatch?.[1]) {
      fields.push({
        name: 'recipient_name',
        value: nameMatch[1].trim(),
        confidence: 80,
        dataType: 'string',
      })
    }

    return fields
  }

  private extractPayslipFields(text: string): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract gross pay
    const grossMatch = text.match(/(?:gross|total earnings)[:\s]*[$₦]?([\d,]+\.?\d*)/i)
    if (grossMatch?.[1]) {
      fields.push({
        name: 'gross_pay',
        value: grossMatch[1].replace(/,/g, ''),
        confidence: 85,
        dataType: 'currency',
      })
    }

    // Extract net pay
    const netMatch = text.match(/(?:net|take home)[:\s]*[$₦]?([\d,]+\.?\d*)/i)
    if (netMatch?.[1]) {
      fields.push({
        name: 'net_pay',
        value: netMatch[1].replace(/,/g, ''),
        confidence: 85,
        dataType: 'currency',
      })
    }

    return fields
  }

  private extractIdDocumentFields(text: string): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract ID number
    const idMatch = text.match(/(?:id|number)[:\s#]*([A-Z0-9]+)/i)
    if (idMatch?.[1]) {
      fields.push({
        name: 'id_number',
        value: idMatch[1],
        confidence: 90,
        dataType: 'string',
      })
    }

    return fields
  }

  private extractGenericFields(text: string): ExtractedField[] {
    const fields: ExtractedField[] = []

    // Extract dates
    const dateMatch = text.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/g)
    if (dateMatch) {
      fields.push({
        name: 'date',
        value: dateMatch[0] ?? '',
        confidence: 70,
        dataType: 'date',
      })
    }

    return fields
  }

  /**
   * Extract data from transcript document
   */
  extractFromTranscript(text: string, _ocrResult: OCRResultData): Record<string, unknown> {
    const fields = this.extractTranscriptFields(text)
    return this.fieldsToRecord(fields)
  }

  /**
   * Extract data from bank statement document
   */
  extractFromBankStatement(text: string): Record<string, unknown> {
    const fields = this.extractBankStatementFields(text)
    return this.fieldsToRecord(fields)
  }

  /**
   * Extract data from payslip document
   */
  extractFromPayslip(text: string): Record<string, unknown> {
    const fields = this.extractPayslipFields(text)
    return this.fieldsToRecord(fields)
  }

  /**
   * Extract data from ID document
   */
  extractFromIDDocument(text: string): Record<string, unknown> {
    const fields = this.extractIdDocumentFields(text)
    return this.fieldsToRecord(fields)
  }

  /**
   * Convert fields array to record
   */
  private fieldsToRecord(fields: ExtractedField[]): Record<string, unknown> {
    const record: Record<string, unknown> = {}
    for (const field of fields) {
      record[field.name] = field.value
    }
    return record
  }
}
