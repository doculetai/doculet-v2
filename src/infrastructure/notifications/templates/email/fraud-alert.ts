/**
 * Fraud Alert Email Template (Admin)
 *
 * Sent to administrators when potential fraud is detected.
 */

import { baseLayout } from './base-layout'

export interface FraudSignal {
  readonly type: string
  readonly description: string
  readonly severity: 'low' | 'medium' | 'high' | 'critical'
  readonly detectedAt: Date
}

export interface FraudAlertEmailData {
  readonly adminName: string
  readonly userId: string
  readonly userEmail: string
  readonly userName: string
  readonly fraudSignals: FraudSignal[]
  readonly riskScore: number
  readonly detectedAt: Date
  readonly reviewUrl: string
}

/**
 * Get risk level styling based on score
 */
function getRiskLevelStyles(score: number): {
  backgroundColor: string
  borderColor: string
  textColor: string
  label: string
} {
  if (score >= 80) {
    return {
      backgroundColor: '#fef2f2',
      borderColor: '#fecaca',
      textColor: '#991b1b',
      label: 'Critical Risk',
    }
  } else if (score >= 60) {
    return {
      backgroundColor: '#fff7ed',
      borderColor: '#fed7aa',
      textColor: '#9a3412',
      label: 'High Risk',
    }
  } else if (score >= 40) {
    return {
      backgroundColor: '#fffbeb',
      borderColor: '#fde68a',
      textColor: '#92400e',
      label: 'Medium Risk',
    }
  } else {
    return {
      backgroundColor: '#eff6ff',
      borderColor: '#bfdbfe',
      textColor: '#1e40af',
      label: 'Low Risk',
    }
  }
}

/**
 * Get severity badge HTML
 */
function getSeverityBadge(severity: 'low' | 'medium' | 'high' | 'critical'): string {
  const styles = {
    low: 'background-color: #dbeafe; color: #1e40af;',
    medium: 'background-color: #fef3c7; color: #92400e;',
    high: 'background-color: #fed7aa; color: #9a3412;',
    critical: 'background-color: #fecaca; color: #991b1b;',
  }
  return `<span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; ${styles[severity]}">${severity.toUpperCase()}</span>`
}

/**
 * Generate fraud alert email HTML
 */
export function fraudAlertEmail(data: FraudAlertEmailData): string {
  const riskStyles = getRiskLevelStyles(data.riskScore)

  const formattedDate = data.detectedAt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const signalsHtml = data.fraudSignals.map(signal => {
    const signalDate = signal.detectedAt.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
    return `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          ${getSeverityBadge(signal.severity)}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; font-weight: 600;">
          ${signal.type}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
          ${signal.description}
        </td>
        <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6B7280; font-size: 14px;">
          ${signalDate}
        </td>
      </tr>
    `
  }).join('')

  const content = `
    <h1 style="color: ${riskStyles.textColor};">Fraud Alert: ${riskStyles.label}</h1>

    <p>Hi ${data.adminName},</p>

    <p>A potential fraud case has been detected and requires your immediate attention.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${riskStyles.backgroundColor}; border: 1px solid ${riskStyles.borderColor}; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Risk Score</span>
              </td>
              <td style="padding: 8px 0; text-align: right;">
                <span style="font-size: 24px; font-weight: bold; color: ${riskStyles.textColor};">${data.riskScore}/100</span>
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-top: 1px solid ${riskStyles.borderColor};">
                <span style="color: #6B7280;">User</span>
              </td>
              <td style="padding: 8px 0; border-top: 1px solid ${riskStyles.borderColor}; text-align: right; font-weight: 600;">
                ${data.userName}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Email</span>
              </td>
              <td style="padding: 8px 0; text-align: right;">
                ${data.userEmail}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">User ID</span>
              </td>
              <td style="padding: 8px 0; text-align: right; font-family: monospace; font-size: 14px;">
                ${data.userId}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Detected At</span>
              </td>
              <td style="padding: 8px 0; text-align: right;">
                ${formattedDate}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <h2 style="margin: 24px 0 16px;">Fraud Signals Detected</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
      <tr style="background-color: #f9fafb;">
        <th style="padding: 12px; text-align: left; font-weight: 600; border-bottom: 1px solid #e5e7eb;">Severity</th>
        <th style="padding: 12px; text-align: left; font-weight: 600; border-bottom: 1px solid #e5e7eb;">Type</th>
        <th style="padding: 12px; text-align: left; font-weight: 600; border-bottom: 1px solid #e5e7eb;">Description</th>
        <th style="padding: 12px; text-align: left; font-weight: 600; border-bottom: 1px solid #e5e7eb;">Time</th>
      </tr>
      ${signalsHtml}
    </table>

    <p class="text-center" style="margin-top: 24px;">
      <a href="${data.reviewUrl}" class="button" style="background-color: ${riskStyles.textColor};">Review Case Now</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
      Please review this case promptly. Depending on the severity, you may need to suspend the user account or escalate to the security team.
    </p>

    <p>Best regards,<br>Doculet Security System</p>
  `

  return baseLayout({
    previewText: `FRAUD ALERT: Risk Score ${data.riskScore}/100 - User: ${data.userName}`,
    content,
  })
}
