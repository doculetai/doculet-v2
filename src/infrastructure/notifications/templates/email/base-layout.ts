/**
 * Base Email Layout
 *
 * Common layout wrapper for all email templates.
 */

export interface BaseLayoutProps {
  readonly previewText?: string
  readonly content: string
  readonly footerText?: string
}

/**
 * Generate base email layout HTML
 */
export function baseLayout(props: BaseLayoutProps): string {
  const { previewText, content, footerText } = props

  const year = new Date().getFullYear()
  const footer = footerText ?? `&copy; ${year} Doculet. All rights reserved.`

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>Doculet</title>
  <!--[if mso]>
  <style type="text/css">
    table { border-collapse: collapse; }
    td { padding: 0; }
  </style>
  <![endif]-->
  <style type="text/css">
    /* Reset */
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; }

    /* Base styles */
    body {
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      background-color: #f4f4f5;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #27272a;
    }

    /* Container */
    .container {
      max-width: 600px;
      margin: 0 auto;
      padding: 40px 20px;
    }

    /* Card */
    .card {
      background-color: #ffffff;
      border-radius: 8px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }

    /* Header */
    .header {
      background-color: #18181b;
      padding: 24px 32px;
      text-align: center;
    }

    .logo {
      height: 32px;
      width: auto;
    }

    /* Content */
    .content {
      padding: 32px;
    }

    /* Typography */
    h1 {
      color: #18181b;
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 16px;
    }

    h2 {
      color: #18181b;
      font-size: 20px;
      font-weight: 600;
      margin: 0 0 12px;
    }

    p {
      color: #52525b;
      font-size: 16px;
      margin: 0 0 16px;
    }

    /* Button */
    .button {
      display: inline-block;
      background-color: #18181b;
      color: #ffffff !important;
      font-size: 16px;
      font-weight: 500;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 6px;
      margin: 8px 0;
    }

    .button:hover {
      background-color: #27272a;
    }

    /* Footer */
    .footer {
      padding: 24px 32px;
      text-align: center;
      color: #71717a;
      font-size: 14px;
    }

    .footer a {
      color: #71717a;
      text-decoration: underline;
    }

    /* Utility */
    .text-center { text-align: center; }
    .text-muted { color: #71717a; }
    .text-small { font-size: 14px; }
    .mt-4 { margin-top: 16px; }
    .mb-4 { margin-bottom: 16px; }
  </style>
</head>
<body>
  ${previewText ? `<div style="display: none; max-height: 0; overflow: hidden;">${previewText}</div>` : ''}

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td class="container">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="card">
          <!-- Header -->
          <tr>
            <td class="header">
              <img src="https://doculet.com/logo-white.svg" alt="Doculet" class="logo" />
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td class="content">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="footer">
              <p>${footer}</p>
              <p class="text-small">
                <a href="https://doculet.com/privacy">Privacy Policy</a> &bull;
                <a href="https://doculet.com/terms">Terms of Service</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}
