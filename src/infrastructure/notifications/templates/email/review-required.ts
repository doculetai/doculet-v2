/**
 * Review Required Email Template (Admin)
 *
 * Sent to administrators when a manual review is required.
 */

import { baseLayout } from './base-layout'

export type ReviewPriority = 'low' | 'normal' | 'high' | 'urgent'

export interface ReviewRequiredEmailData {
  readonly adminName: string
  readonly reviewType: string
  readonly reviewSubject: string
  readonly priority: ReviewPriority
  readonly slaDeadline: Date
  readonly requestedAt: Date
  readonly requestedBy: string
  readonly description: string
  readonly reviewUrl: string
}

/**
 * Get priority styling based on level
 */
function getPriorityStyles(priority: ReviewPriority): {
  backgroundColor: string
  borderColor: string
  textColor: string
  label: string
  icon: string
} {
  switch (priority) {
    case 'urgent':
      return {
        backgroundColor: '#fef2f2',
        borderColor: '#fecaca',
        textColor: '#991b1b',
        label: 'URGENT',
        icon: '&#9888;',
      }
    case 'high':
      return {
        backgroundColor: '#fff7ed',
        borderColor: '#fed7aa',
        textColor: '#9a3412',
        label: 'HIGH PRIORITY',
        icon: '&#9888;',
      }
    case 'normal':
      return {
        backgroundColor: '#eff6ff',
        borderColor: '#bfdbfe',
        textColor: '#1e40af',
        label: 'NORMAL',
        icon: '&#9432;',
      }
    case 'low':
      return {
        backgroundColor: '#f0fdf4',
        borderColor: '#86efac',
        textColor: '#166534',
        label: 'LOW',
        icon: '&#9432;',
      }
  }
}

/**
 * Calculate time remaining until SLA deadline
 */
function getTimeRemaining(deadline: Date): string {
  const now = new Date()
  const diff = deadline.getTime() - now.getTime()

  if (diff <= 0) {
    return 'OVERDUE'
  }

  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  if (hours > 24) {
    const days = Math.floor(hours / 24)
    return `${days} day${days > 1 ? 's' : ''} remaining`
  } else if (hours > 0) {
    return `${hours}h ${minutes}m remaining`
  } else {
    return `${minutes} minutes remaining`
  }
}

/**
 * Generate review required email HTML
 */
export function reviewRequiredEmail(data: ReviewRequiredEmailData): string {
  const priorityStyles = getPriorityStyles(data.priority)
  const timeRemaining = getTimeRemaining(data.slaDeadline)
  const isOverdue = timeRemaining === 'OVERDUE'

  const formattedSlaDeadline = data.slaDeadline.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const formattedRequestedAt = data.requestedAt.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const slaStatusHtml = isOverdue
    ? `<span style="color: #991b1b; font-weight: bold;">OVERDUE - Immediate action required</span>`
    : `<span style="color: ${priorityStyles.textColor}; font-weight: 600;">${timeRemaining}</span>`

  const content = `
    <h1>Review Required: ${data.reviewType}</h1>

    <p>Hi ${data.adminName},</p>

    <p>A ${data.reviewType.toLowerCase()} requires your review and approval.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${priorityStyles.backgroundColor}; border: 1px solid ${priorityStyles.borderColor}; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="color: ${priorityStyles.textColor}; font-weight: 600; margin: 0 0 12px; font-size: 16px;">
            ${priorityStyles.icon} ${priorityStyles.label}
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor};">
                <span style="color: #6B7280;">Review Type</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor}; text-align: right; font-weight: 600;">
                ${data.reviewType}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor};">
                <span style="color: #6B7280;">Subject</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor}; text-align: right;">
                ${data.reviewSubject}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor};">
                <span style="color: #6B7280;">Requested By</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor}; text-align: right;">
                ${data.requestedBy}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor};">
                <span style="color: #6B7280;">Requested At</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor}; text-align: right;">
                ${formattedRequestedAt}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor};">
                <span style="color: #6B7280;">SLA Deadline</span>
              </td>
              <td style="padding: 8px 0; border-bottom: 1px solid ${priorityStyles.borderColor}; text-align: right;">
                ${formattedSlaDeadline}
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0;">
                <span style="color: #6B7280;">Time Remaining</span>
              </td>
              <td style="padding: 8px 0; text-align: right;">
                ${slaStatusHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    ${data.description ? `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 20px;">
          <p style="font-weight: 600; margin: 0 0 8px;">Description:</p>
          <p style="margin: 0; color: #4b5563;">${data.description}</p>
        </td>
      </tr>
    </table>
    ` : ''}

    <p class="text-center">
      <a href="${data.reviewUrl}" class="button" style="background-color: ${priorityStyles.textColor};">Start Review</a>
    </p>

    <p style="color: #6B7280; font-size: 14px; margin-top: 24px;">
      ${data.priority === 'urgent' || data.priority === 'high'
        ? 'This is a high-priority review. Please complete it as soon as possible to meet SLA requirements.'
        : 'Please complete this review before the SLA deadline to maintain service quality.'}
    </p>

    <p>Best regards,<br>Doculet Review System</p>
  `

  const previewPrefix = data.priority === 'urgent' ? 'URGENT: ' : data.priority === 'high' ? 'HIGH PRIORITY: ' : ''
  return baseLayout({
    previewText: `${previewPrefix}Review Required - ${data.reviewType}: ${data.reviewSubject}`,
    content,
  })
}
