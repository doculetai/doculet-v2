/**
 * Email Template Registry
 *
 * Contains all email templates as inline HTML strings.
 * Templates use {{variable}} syntax for interpolation.
 */

import type { EmailTemplate, TemplateDataMap } from '../types'
import type { EmailBrandingSpec } from '@/domain/shared/branding/value-objects/email-branding'
import type { ColorPalette } from '@/domain/shared/branding/value-objects/color-palette'
import {
  wrapInLayout,
  heading,
  paragraph,
  button,
  buttonSecondary,
  infoBox,
  successBox,
  warningBox,
  dangerBox,
  divider,
  keyValue,
} from './base-layout'

/**
 * Template definition with subject and body generator
 */
interface TemplateDefinition<T extends EmailTemplate> {
  subject: (data: TemplateDataMap[T]) => string
  body: (data: TemplateDataMap[T], branding?: EmailBrandingSpec, colors?: ColorPalette) => string
}

/**
 * Template registry containing all email templates
 */
export const templates: {
  [K in EmailTemplate]: TemplateDefinition<K>
} = {
  // ============================================================================
  // User Lifecycle Templates
  // ============================================================================

  welcome: {
    subject: (data) => `Welcome to Doculet, ${data.userName}!`,
    body: (data) => wrapInLayout(`
      ${heading('Welcome to Doculet!')}
      ${paragraph(`Hi ${data.userName},`)}
      ${paragraph('Thank you for joining Doculet! We\'re excited to help you on your educational journey.')}
      ${paragraph(`You've registered as a <strong>${data.role}</strong>. Here's what you can do next:`)}
      ${infoBox(`
        <p style="margin: 0 0 8px 0;"><strong>Complete your profile</strong> - Add your details to get started</p>
        <p style="margin: 0 0 8px 0;"><strong>Verify your identity</strong> - Quick and secure verification</p>
        <p style="margin: 0;"><strong>Upload documents</strong> - Start your document verification</p>
      `)}
      ${data.verificationUrl ? button('Verify Your Email', data.verificationUrl) : ''}
      ${paragraph('If you have any questions, our support team is here to help.')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  email_verified: {
    subject: () => 'Email Verified Successfully',
    body: (data) => wrapInLayout(`
      ${heading('Email Verified!')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox('Your email address has been successfully verified.')}
      ${paragraph('You can now access all features of your Doculet account.')}
      ${button('Go to Dashboard', 'https://doculet.dev/dashboard')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  email_verification: {
    subject: () => 'Verify Your Email Address',
    body: (data) => wrapInLayout(`
      ${heading('Verify Your Email')}
      ${paragraph(`Hi ${data.userName},`)}
      ${paragraph('Please verify your email address by clicking the button below:')}
      ${button('Verify Email', data.verificationUrl)}
      ${warningBox(`This link expires in ${data.expiresIn}. If you didn't request this, you can safely ignore this email.`)}
      ${paragraph('If the button doesn\'t work, copy and paste this link into your browser:', true)}
      ${paragraph(`<a href="${data.verificationUrl}" style="color: #4F46E5; word-break: break-all;">${data.verificationUrl}</a>`, true)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  password_reset: {
    subject: () => 'Reset Your Password',
    body: (data) => wrapInLayout(`
      ${heading('Reset Your Password')}
      ${paragraph(`Hi ${data.userName},`)}
      ${paragraph('We received a request to reset your password. Click the button below to create a new password:')}
      ${button('Reset Password', data.resetUrl)}
      ${warningBox(`This link expires in ${data.expiresIn}. If you didn't request this, please ignore this email and your password will remain unchanged.`)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  account_suspended: {
    subject: () => 'Account Suspended',
    body: (data) => wrapInLayout(`
      ${heading('Account Suspended')}
      ${paragraph(`Hi ${data.userName},`)}
      ${warningBox(`Your account has been suspended for the following reason:<br><br><strong>${data.reason}</strong>`)}
      ${paragraph('If you believe this is a mistake or would like to appeal, please contact our support team.')}
      ${button('Contact Support', `mailto:${data.supportEmail}`)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  account_reactivated: {
    subject: () => 'Account Reactivated',
    body: (data) => wrapInLayout(`
      ${heading('Account Reactivated')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox('Great news! Your account has been reactivated.')}
      ${paragraph('You now have full access to all Doculet features.')}
      ${button('Go to Dashboard', 'https://doculet.dev/dashboard')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  // ============================================================================
  // Document Verification Templates
  // ============================================================================

  document_verified: {
    subject: (data) => `Document Verified: ${data.documentType}`,
    body: (data) => wrapInLayout(`
      ${heading('Document Verified!')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox(`Your <strong>${data.documentType}</strong> has been successfully verified.`)}
      ${keyValue('Document Type', data.documentType)}
      ${keyValue('Trust Score', `${data.trustScore}%`)}
      ${data.documentUrl ? button('View Document', data.documentUrl) : ''}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  document_verified_email: {
    subject: (data) => `Document Verified: ${data.documentType}`,
    body: (data) => wrapInLayout(`
      ${heading('Document Verified')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox(`Your <strong>${data.documentType}</strong> has been verified with a trust score of <strong>${data.trustScore}%</strong>.`)}
      ${button('View Documents', 'https://doculet.dev/documents')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  document_rejected: {
    subject: (data) => `Document Requires Attention: ${data.documentType}`,
    body: (data) => wrapInLayout(`
      ${heading('Document Verification Failed')}
      ${paragraph(`Hi ${data.userName},`)}
      ${warningBox(`Your <strong>${data.documentType}</strong> could not be verified.`)}
      ${keyValue('Document Type', data.documentType)}
      ${keyValue('Reason', data.reason)}
      ${paragraph('Please upload a new document addressing the issue above.')}
      ${data.documentUrl ? button('Upload New Document', data.documentUrl) : button('Go to Documents', 'https://doculet.dev/documents')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  document_rejected_email: {
    subject: (data) => `Document Requires Attention: ${data.documentType}`,
    body: (data) => wrapInLayout(`
      ${heading('Document Verification Failed')}
      ${paragraph(`Hi ${data.userName},`)}
      ${warningBox(`Your <strong>${data.documentType}</strong> could not be verified: <strong>${data.reason}</strong>`)}
      ${button('Upload New Document', 'https://doculet.dev/documents')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  verification_review: {
    subject: () => 'Your Documents Are Under Review',
    body: (data) => wrapInLayout(`
      ${heading('Documents Under Review')}
      ${paragraph(`Hi ${data.userName},`)}
      ${infoBox('Your documents have been submitted and are currently under review.')}
      ${data.estimatedTime ? paragraph(`Estimated review time: <strong>${data.estimatedTime}</strong>`) : ''}
      ${paragraph('We\'ll notify you as soon as the review is complete.')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  // ============================================================================
  // Wallet & Payment Templates
  // ============================================================================

  wallet_funded: {
    subject: (data) => `Wallet Funded: ${data.currency} ${data.amount}`,
    body: (data) => wrapInLayout(`
      ${heading('Wallet Funded')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox(`Your wallet has been funded with <strong>${data.currency} ${data.amount}</strong>.`)}
      ${data.newBalance ? keyValue('New Balance', `${data.currency} ${data.newBalance}`) : ''}
      ${button('View Wallet', 'https://doculet.dev/wallet')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  wallet_funded_email: {
    subject: (data) => `Wallet Funded: ${data.currency} ${data.amount}`,
    body: (data) => wrapInLayout(`
      ${heading('Wallet Funded')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox(`Your wallet has been credited with <strong>${data.currency} ${data.amount}</strong>.`)}
      ${keyValue('Transaction ID', data.transactionId)}
      ${data.newBalance ? keyValue('New Balance', `${data.currency} ${data.newBalance}`) : ''}
      ${button('View Transaction', 'https://doculet.dev/wallet/transactions')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  insufficient_credits: {
    subject: () => 'Insufficient Credits',
    body: (data) => wrapInLayout(`
      ${heading('Insufficient Credits')}
      ${paragraph(`Hi ${data.userName},`)}
      ${warningBox('You don\'t have enough credits to complete this action.')}
      ${keyValue('Required Amount', `${data.currency} ${data.requiredAmount}`)}
      ${keyValue('Available Balance', `${data.currency} ${data.availableAmount}`)}
      ${button('Add Funds', data.fundUrl)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  payment_received: {
    subject: (data) => `Payment Received: ${data.currency} ${data.amount}`,
    body: (data) => wrapInLayout(`
      ${heading('Payment Received')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox('Thank you! Your payment has been received.')}
      ${keyValue('Amount', `${data.currency} ${data.amount}`)}
      ${keyValue('Transaction ID', data.transactionId)}
      ${data.description ? keyValue('Description', data.description) : ''}
      ${button('View Receipt', 'https://doculet.dev/payments')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  payment_failed: {
    subject: () => 'Payment Failed',
    body: (data) => wrapInLayout(`
      ${heading('Payment Failed')}
      ${paragraph(`Hi ${data.userName},`)}
      ${warningBox(`Your payment${data.amount ? ` of <strong>${data.amount}</strong>` : ''} could not be processed.`)}
      ${data.reason ? keyValue('Reason', data.reason) : ''}
      ${paragraph('Please update your payment method and try again.')}
      ${button('Update Payment Method', data.updatePaymentUrl)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  // ============================================================================
  // Subscription Templates
  // ============================================================================

  subscription_created: {
    subject: (data) => `Welcome to ${data.planType}!`,
    body: (data) => wrapInLayout(`
      ${heading('Subscription Activated')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox(`You're now subscribed to the <strong>${data.planType}</strong> plan!`)}
      ${keyValue('Plan', data.planType)}
      ${keyValue('Billing Cycle', data.billingCycle)}
      ${data.amount ? keyValue('Amount', data.amount) : ''}
      ${data.nextBillingDate ? keyValue('Next Billing', data.nextBillingDate) : ''}
      ${button('Manage Subscription', 'https://doculet.dev/settings/subscription')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  subscription_cancelled: {
    subject: () => 'Subscription Cancelled',
    body: (data) => wrapInLayout(`
      ${heading('Subscription Cancelled')}
      ${paragraph(`Hi ${data.userName},`)}
      ${infoBox(`Your <strong>${data.planType}</strong> subscription has been cancelled.`)}
      ${keyValue('Effective Date', data.effectiveDate)}
      ${paragraph('You\'ll continue to have access until the end of your current billing period.')}
      ${buttonSecondary('Resubscribe', 'https://doculet.dev/pricing')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  subscription_renewed: {
    subject: (data) => `Subscription Renewed: ${data.planType}`,
    body: (data) => wrapInLayout(`
      ${heading('Subscription Renewed')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox(`Your <strong>${data.planType}</strong> subscription has been renewed.`)}
      ${keyValue('Amount Charged', data.amount)}
      ${keyValue('Next Billing Date', data.nextBillingDate)}
      ${button('View Subscription', 'https://doculet.dev/settings/subscription')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  subscription_expiring: {
    subject: () => 'Subscription Expiring Soon',
    body: (data) => wrapInLayout(`
      ${heading('Subscription Expiring')}
      ${paragraph(`Hi ${data.userName},`)}
      ${warningBox(`Your <strong>${data.planType}</strong> subscription will expire on <strong>${data.expirationDate}</strong>.`)}
      ${paragraph('Renew now to keep your access to all premium features.')}
      ${button('Renew Subscription', data.renewUrl)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  // ============================================================================
  // Sponsorship Templates
  // ============================================================================

  sponsor_invitation: {
    subject: (data) => `${data.sponsorName} invited you to sponsor ${data.studentName}`,
    body: (data) => wrapInLayout(`
      ${heading('Sponsorship Invitation')}
      ${paragraph(`Hello,`)}
      ${infoBox(`<strong>${data.sponsorName}</strong> has invited you to sponsor <strong>${data.studentName}</strong>'s education through Doculet.`)}
      ${paragraph('As a sponsor, you can help support their educational journey and receive regular updates on their progress.')}
      ${button('Accept Invitation', data.invitationUrl)}
      ${warningBox(`This invitation expires in ${data.expiresIn}.`)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  sponsorship_accepted: {
    subject: (data) => `${data.studentName} accepted your sponsorship`,
    body: (data) => wrapInLayout(`
      ${heading('Sponsorship Accepted')}
      ${paragraph(`Hi ${data.sponsorName},`)}
      ${successBox(`Great news! <strong>${data.studentName}</strong> has accepted your sponsorship offer.`)}
      ${paragraph('You can now view their profile and track their educational progress.')}
      ${button('View Student Profile', 'https://doculet.dev/sponsorships')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  sponsorship_revoked: {
    subject: () => 'Sponsorship Ended',
    body: (data) => wrapInLayout(`
      ${heading('Sponsorship Ended')}
      ${paragraph(`Hi ${data.studentName},`)}
      ${warningBox('Your sponsorship has been ended.')}
      ${data.reason ? keyValue('Reason', data.reason) : ''}
      ${paragraph('If you have questions, please contact our support team.')}
      ${button('Contact Support', 'mailto:support@doculet.dev')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  // ============================================================================
  // Application Templates
  // ============================================================================

  application_submitted: {
    subject: () => 'Application Submitted',
    body: (data) => wrapInLayout(`
      ${heading('Application Submitted')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox('Your application has been successfully submitted!')}
      ${keyValue('Application ID', data.applicationId)}
      ${data.programName ? keyValue('Program', data.programName) : ''}
      ${data.universityName ? keyValue('University', data.universityName) : ''}
      ${paragraph('We\'ll notify you once there\'s an update on your application.')}
      ${button('Track Application', 'https://doculet.dev/applications')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  application_approved: {
    subject: () => 'Application Approved!',
    body: (data) => wrapInLayout(`
      ${heading('Congratulations!')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox('Your application has been approved!')}
      ${keyValue('Application ID', data.applicationId)}
      ${data.programName ? keyValue('Program', data.programName) : ''}
      ${data.universityName ? keyValue('University', data.universityName) : ''}
      ${data.nextSteps ? infoBox(`<strong>Next Steps:</strong><br>${data.nextSteps}`) : ''}
      ${button('View Application', 'https://doculet.dev/applications')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  application_rejected: {
    subject: () => 'Application Update',
    body: (data) => wrapInLayout(`
      ${heading('Application Update')}
      ${paragraph(`Hi ${data.userName},`)}
      ${warningBox('Unfortunately, your application was not successful.')}
      ${keyValue('Application ID', data.applicationId)}
      ${data.programName ? keyValue('Program', data.programName) : ''}
      ${data.reason ? keyValue('Reason', data.reason) : ''}
      ${paragraph('Don\'t give up! You can apply to other programs or reapply in the future.')}
      ${button('Explore Programs', 'https://doculet.dev/programs')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  application_update: {
    subject: (data) => `Application Update: ${data.status}`,
    body: (data) => wrapInLayout(`
      ${heading('Application Update')}
      ${paragraph(`Hi ${data.userName},`)}
      ${infoBox(`Your application status has been updated to: <strong>${data.status}</strong>`)}
      ${keyValue('Application ID', data.applicationId)}
      ${data.message ? paragraph(data.message) : ''}
      ${button('View Application', 'https://doculet.dev/applications')}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  // ============================================================================
  // New Templates
  // ============================================================================

  verification_expiring: {
    subject: (data) => `Your ${data.documentType} verification expires in ${data.daysUntilExpiry} days`,
    body: (data) => {
      const urgencyLevel = data.daysUntilExpiry <= 3 ? 'critical' : data.daysUntilExpiry <= 7 ? 'warning' : 'notice'
      const urgencyStyles = {
        critical: { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B', label: 'Urgent Action Required' },
        warning: { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E', label: 'Action Required Soon' },
        notice: { bg: '#EFF6FF', border: '#3B82F6', text: '#1E40AF', label: 'Upcoming Expiry Notice' },
      }
      const style = urgencyStyles[urgencyLevel]
      return wrapInLayout(`
        ${heading('Verification Expiring Soon')}
        ${paragraph(`Hi ${data.userName},`)}
        <table role="presentation" style="width: 100%; margin: 20px 0;">
          <tr>
            <td style="padding: 16px 20px; background-color: ${style.bg}; border-left: 4px solid ${style.border}; border-radius: 4px; color: ${style.text};">
              <strong>${style.label}</strong><br><br>
              Your <strong>${data.documentType}</strong> verification for "${data.documentName}" expires on <strong>${data.expiryDate}</strong>.
              <br><br>
              <strong>Time Remaining:</strong> ${data.daysUntilExpiry} day${data.daysUntilExpiry !== 1 ? 's' : ''}
            </td>
          </tr>
        </table>
        ${paragraph('Please renew your verification before the expiry date to maintain uninterrupted access to all features.')}
        ${button('Renew Verification', data.renewUrl)}
        ${divider()}
        ${paragraph('Best regards,<br>The Doculet Team', true)}
      `)
    },
  },

  payment_success: {
    subject: (data) => `Payment Confirmed: ${data.currency} ${data.amount}`,
    body: (data) => wrapInLayout(`
      ${heading('Payment Successful')}
      ${paragraph(`Hi ${data.userName},`)}
      ${successBox('Your payment has been successfully processed. Thank you!')}
      ${keyValue('Amount', `${data.currency} ${data.amount}`)}
      ${keyValue('Reference', data.paymentReference)}
      ${keyValue('Date', data.paymentDate)}
      ${keyValue('Description', data.description)}
      ${button('View Receipt', data.receiptUrl)}
      ${divider()}
      ${paragraph('Best regards,<br>The Doculet Team', true)}
    `),
  },

  identity_verified: {
    subject: (data) => `Your ${data.verificationType} has been verified`,
    body: (data) => {
      const typeLabels = {
        BVN: 'Bank Verification Number (BVN)',
        NIN: 'National Identification Number (NIN)',
        BVN_NIN: 'BVN and NIN',
      }
      return wrapInLayout(`
        ${heading('Identity Verified!')}
        ${paragraph(`Hi ${data.userName},`)}
        ${successBox(`Your <strong>${typeLabels[data.verificationType]}</strong> has been successfully verified.`)}
        ${keyValue('Verification Type', typeLabels[data.verificationType])}
        ${keyValue('ID Number', data.maskedId)}
        ${keyValue('Verified On', data.verifiedDate)}
        ${infoBox(`
          <strong>What this means for you:</strong><br>
          <ul style="margin: 8px 0 0 0; padding-left: 20px;">
            <li>Higher transaction limits</li>
            <li>Access to premium features</li>
            <li>Faster document verification</li>
            <li>Enhanced account security</li>
          </ul>
        `)}
        ${button('Go to Dashboard', data.dashboardUrl)}
        ${divider()}
        ${paragraph('Best regards,<br>The Doculet Team', true)}
      `)
    },
  },

  account_deletion: {
    subject: (data) => `Account Deletion Scheduled - ${data.daysRemaining} days remaining`,
    body: (data) => {
      const urgencyLevel = data.daysRemaining <= 3 ? 'critical' : data.daysRemaining <= 7 ? 'warning' : 'notice'
      const box = urgencyLevel === 'critical' ? dangerBox : warningBox
      return wrapInLayout(`
        ${heading('Account Scheduled for Deletion')}
        ${paragraph(`Hi ${data.userName},`)}
        ${box(`Your account is scheduled for permanent deletion on <strong>${data.scheduledDeletionDate}</strong>.<br><br><strong>Time Remaining:</strong> ${data.daysRemaining} day${data.daysRemaining !== 1 ? 's' : ''}`)}
        ${warningBox(`
          <strong>What happens when your account is deleted:</strong><br>
          <ul style="margin: 8px 0 0 0; padding-left: 20px;">
            <li>All your personal data will be permanently erased</li>
            <li>Your documents and verifications will be removed</li>
            <li>Your transaction history will be deleted</li>
            <li>This action cannot be reversed</li>
          </ul>
        `)}
        ${paragraph('<strong>Changed your mind?</strong> You can cancel the deletion any time before the scheduled date.')}
        ${button('Cancel Account Deletion', data.cancelUrl)}
        ${divider()}
        ${paragraph('Best regards,<br>The Doculet Team', true)}
      `)
    },
  },

  // ============================================================================
  // Admin Templates
  // ============================================================================

  fraud_alert: {
    subject: (data) => `FRAUD ALERT: Risk Score ${data.riskScore}/100 - ${data.userName}`,
    body: (data) => {
      const riskLevel = data.riskScore >= 80 ? 'critical' : data.riskScore >= 60 ? 'high' : data.riskScore >= 40 ? 'medium' : 'low'
      const riskStyles = {
        critical: { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B', label: 'Critical Risk' },
        high: { bg: '#FED7AA', border: '#F97316', text: '#9A3412', label: 'High Risk' },
        medium: { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E', label: 'Medium Risk' },
        low: { bg: '#EFF6FF', border: '#3B82F6', text: '#1E40AF', label: 'Low Risk' },
      }
      const style = riskStyles[riskLevel]
      const signalsHtml = data.fraudSignals.map(signal => {
        const severityColors = {
          low: '#3B82F6',
          medium: '#F59E0B',
          high: '#F97316',
          critical: '#EF4444',
        }
        return `<tr>
          <td style="padding: 8px; border-bottom: 1px solid #E5E7EB;"><span style="color: ${severityColors[signal.severity]}; font-weight: 600;">${signal.severity.toUpperCase()}</span></td>
          <td style="padding: 8px; border-bottom: 1px solid #E5E7EB; font-weight: 500;">${signal.type}</td>
          <td style="padding: 8px; border-bottom: 1px solid #E5E7EB;">${signal.description}</td>
          <td style="padding: 8px; border-bottom: 1px solid #E5E7EB; color: #6B7280;">${signal.detectedAt}</td>
        </tr>`
      }).join('')
      return wrapInLayout(`
        ${heading(`Fraud Alert: ${style.label}`)}
        ${paragraph(`Hi ${data.adminName},`)}
        ${paragraph('A potential fraud case has been detected and requires your immediate attention.')}
        <table role="presentation" style="width: 100%; margin: 20px 0;">
          <tr>
            <td style="padding: 16px 20px; background-color: ${style.bg}; border-left: 4px solid ${style.border}; border-radius: 4px;">
              <span style="font-size: 24px; font-weight: bold; color: ${style.text};">Risk Score: ${data.riskScore}/100</span>
            </td>
          </tr>
        </table>
        ${keyValue('User', data.userName)}
        ${keyValue('Email', data.userEmail)}
        ${keyValue('User ID', data.userId)}
        ${keyValue('Detected At', data.detectedAt)}
        ${heading('Fraud Signals Detected', 2)}
        <table role="presentation" style="width: 100%; border: 1px solid #E5E7EB; border-radius: 8px; margin-bottom: 20px;">
          <tr style="background-color: #F9FAFB;">
            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #E5E7EB;">Severity</th>
            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #E5E7EB;">Type</th>
            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #E5E7EB;">Description</th>
            <th style="padding: 12px; text-align: left; border-bottom: 1px solid #E5E7EB;">Time</th>
          </tr>
          ${signalsHtml}
        </table>
        ${button('Review Case Now', data.reviewUrl)}
        ${divider()}
        ${paragraph('This is an automated alert from Doculet Security System.', true)}
      `)
    },
  },

  review_required: {
    subject: (data) => `${data.priority === 'urgent' ? 'URGENT: ' : data.priority === 'high' ? 'HIGH PRIORITY: ' : ''}Review Required - ${data.reviewType}`,
    body: (data) => {
      const priorityStyles = {
        urgent: { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B', label: 'URGENT' },
        high: { bg: '#FED7AA', border: '#F97316', text: '#9A3412', label: 'HIGH PRIORITY' },
        normal: { bg: '#EFF6FF', border: '#3B82F6', text: '#1E40AF', label: 'NORMAL' },
        low: { bg: '#D1FAE5', border: '#10B981', text: '#166534', label: 'LOW' },
      }
      const style = priorityStyles[data.priority]
      return wrapInLayout(`
        ${heading(`Review Required: ${data.reviewType}`)}
        ${paragraph(`Hi ${data.adminName},`)}
        ${paragraph('A review has been assigned to you and requires your attention.')}
        <table role="presentation" style="width: 100%; margin: 20px 0;">
          <tr>
            <td style="padding: 16px 20px; background-color: ${style.bg}; border-left: 4px solid ${style.border}; border-radius: 4px; color: ${style.text};">
              <strong>${style.label}</strong>
            </td>
          </tr>
        </table>
        ${keyValue('Review Type', data.reviewType)}
        ${keyValue('Subject', data.reviewSubject)}
        ${keyValue('Requested By', data.requestedBy)}
        ${keyValue('Requested At', data.requestedAt)}
        ${keyValue('SLA Deadline', data.slaDeadline)}
        ${data.description ? infoBox(`<strong>Description:</strong><br>${data.description}`) : ''}
        ${button('Start Review', data.reviewUrl)}
        ${divider()}
        ${paragraph('This is an automated notification from Doculet Review System.', true)}
      `)
    },
  },
}

/**
 * Get a template by ID
 */
export function getTemplate<T extends EmailTemplate>(
  templateId: T
): TemplateDefinition<T> | undefined {
  return templates[templateId] as TemplateDefinition<T> | undefined
}

/**
 * Render a template with data
 */
export function renderEmailTemplate<T extends EmailTemplate>(
  templateId: T,
  data: TemplateDataMap[T],
  branding?: EmailBrandingSpec,
  colors?: ColorPalette
): { subject: string; html: string } | null {
  const template = getTemplate(templateId)

  if (!template) {
    console.error(`[Email] Template not found: ${templateId}`)
    return null
  }

  return {
    subject: template.subject(data),
    html: template.body(data, branding, colors),
  }
}
