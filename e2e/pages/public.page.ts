import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * Public Pages Page Object
 *
 * Handles interactions with public verification pages:
 * - Certificate view (/certificate/[id])
 * - Share view (/share/[token])
 * - Verification (/verify/[code])
 */
export class PublicPage extends BasePage {
  // ============================================
  // Locators - Certificate Page
  // ============================================

  /** Certificate container */
  get certificateContainer(): Locator {
    return this.page.locator('[data-testid="certificate-container"]').or(
      this.page.locator('main').filter({ hasText: /certificate|credential/i })
    );
  }

  /** Certificate title/name */
  get certificateTitle(): Locator {
    return this.page.getByRole('heading', { level: 1 }).first();
  }

  /** Certificate holder name */
  get holderName(): Locator {
    return this.page.locator('[data-testid="holder-name"]').or(
      this.page.getByText(/awarded to|issued to|recipient/i).locator('+ *')
    );
  }

  /** Issue date */
  get issueDate(): Locator {
    return this.page.locator('[data-testid="issue-date"]').or(
      this.page.getByText(/issued|date/i).first()
    );
  }

  /** Issuing organization */
  get issuer(): Locator {
    return this.page.locator('[data-testid="issuer"]').or(
      this.page.getByText(/issued by|issuer|organization/i).first()
    );
  }

  /** Certificate image/preview */
  get certificateImage(): Locator {
    return this.page.locator('[data-testid="certificate-image"]').or(
      this.page.locator('img[alt*="certificate"]').or(
        this.page.locator('[class*="certificate"]').locator('img')
      )
    );
  }

  /** Download button */
  get downloadButton(): Locator {
    return this.page.getByRole('button', { name: /download/i }).or(
      this.page.getByRole('link', { name: /download/i })
    );
  }

  /** Share button */
  get shareButton(): Locator {
    return this.page.getByRole('button', { name: /share/i });
  }

  /** Verification badge/status */
  get verificationBadge(): Locator {
    return this.page.locator('[data-testid="verification-badge"]').or(
      this.page.getByText(/verified|authentic|valid/i).first()
    );
  }

  /** QR code for verification */
  get qrCode(): Locator {
    return this.page.locator('[data-testid="qr-code"]').or(
      this.page.locator('img[alt*="QR"]').or(
        this.page.locator('canvas').first()
      )
    );
  }

  // ============================================
  // Locators - Share Page
  // ============================================

  /** Share page container */
  get shareContainer(): Locator {
    return this.page.locator('[data-testid="share-container"]').or(
      this.page.locator('main')
    );
  }

  /** Shared document title */
  get sharedDocumentTitle(): Locator {
    return this.page.getByRole('heading', { level: 1 });
  }

  /** Expiration notice */
  get expirationNotice(): Locator {
    return this.page.locator('[data-testid="expiration-notice"]').or(
      this.page.getByText(/expires|expiration|valid until/i)
    );
  }

  /** Access denied message */
  get accessDeniedMessage(): Locator {
    return this.page.locator('[data-testid="access-denied"]').or(
      this.page.getByText(/access denied|not authorized|expired link/i)
    );
  }

  /** Document preview */
  get documentPreview(): Locator {
    return this.page.locator('[data-testid="document-preview"]').or(
      this.page.locator('iframe').or(
        this.page.locator('[class*="preview"]')
      )
    );
  }

  // ============================================
  // Locators - Verification Page
  // ============================================

  /** Verification page container */
  get verificationContainer(): Locator {
    return this.page.locator('[data-testid="verification-container"]').or(
      this.page.locator('main').filter({ hasText: /verify|verification/i })
    );
  }

  /** Verification code input */
  get verificationCodeInput(): Locator {
    return this.page.getByLabel(/code|verification/i).or(
      this.page.locator('input[placeholder*="code"]').or(
        this.page.locator('input[name*="code"]')
      )
    );
  }

  /** Verify button */
  get verifyButton(): Locator {
    return this.page.getByRole('button', { name: /verify|check|validate/i });
  }

  /** Verification result - success */
  get verificationSuccess(): Locator {
    return this.page.locator('[data-testid="verification-success"]').or(
      this.page.getByText(/verified|authentic|valid|success/i).first()
    );
  }

  /** Verification result - failure */
  get verificationFailure(): Locator {
    return this.page.locator('[data-testid="verification-failure"]').or(
      this.page.getByText(/invalid|not found|failed|error/i).first()
    );
  }

  /** Verification details */
  get verificationDetails(): Locator {
    return this.page.locator('[data-testid="verification-details"]');
  }

  /** Document info in verification result */
  get documentInfo(): Locator {
    return this.page.locator('[data-testid="document-info"]').or(
      this.page.locator('[class*="result"]').filter({ hasText: /document|certificate/i })
    );
  }

  // ============================================
  // Locators - Error States
  // ============================================

  /** Not found message */
  get notFoundMessage(): Locator {
    return this.page.getByText(/not found|404|doesn't exist/i);
  }

  /** Invalid link message */
  get invalidLinkMessage(): Locator {
    return this.page.getByText(/invalid|broken|expired/i);
  }

  /** Loading indicator */
  get loadingIndicator(): Locator {
    return this.page.locator('[data-testid="loading"]').or(
      this.page.getByRole('progressbar').or(
        this.page.getByText(/loading|please wait/i)
      )
    );
  }

  // ============================================
  // Navigation Methods
  // ============================================

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to certificate page
   */
  async goToCertificate(id: string): Promise<void> {
    await this.goto(`/certificate/${id}`);
  }

  /**
   * Navigate to share page
   */
  async goToShare(token: string): Promise<void> {
    await this.goto(`/share/${token}`);
  }

  /**
   * Navigate to verification page
   */
  async goToVerify(code?: string): Promise<void> {
    if (code) {
      await this.goto(`/verify/${code}`);
    } else {
      await this.goto('/verify');
    }
  }

  // ============================================
  // Interaction Methods
  // ============================================

  /**
   * Enter verification code and submit
   */
  async verifyCode(code: string): Promise<void> {
    await this.verificationCodeInput.fill(code);
    await this.verifyButton.click();
  }

  /**
   * Download certificate/document
   */
  async downloadDocument(): Promise<void> {
    // Set up download listener
    const downloadPromise = this.page.waitForEvent('download');
    await this.downloadButton.click();
    const download = await downloadPromise;
    // Optionally save or verify download
    await download.path();
  }

  /**
   * Open share dialog
   */
  async openShareDialog(): Promise<void> {
    await this.shareButton.click();
    // Wait for share dialog/modal to appear
    await this.page.waitForSelector('[role="dialog"]', { state: 'visible' });
  }

  /**
   * Copy share link
   */
  async copyShareLink(): Promise<void> {
    await this.openShareDialog();
    const copyButton = this.page.getByRole('button', { name: /copy/i });
    await copyButton.click();
  }

  /**
   * Wait for verification result
   */
  async waitForVerificationResult(): Promise<'success' | 'failure'> {
    await this.waitForHidden(this.loadingIndicator);

    // Check which result is visible
    const successVisible = await this.verificationSuccess.isVisible().catch(() => false);
    if (successVisible) {
      return 'success';
    }

    const failureVisible = await this.verificationFailure.isVisible().catch(() => false);
    if (failureVisible) {
      return 'failure';
    }

    throw new Error('Verification result not found');
  }

  // ============================================
  // Assertion Methods
  // ============================================

  /**
   * Verify certificate page is displayed
   */
  async expectOnCertificatePage(id: string): Promise<void> {
    await this.expectUrl(`/certificate/${id}`);
    await this.expectVisible(this.certificateContainer);
  }

  /**
   * Verify share page is displayed
   */
  async expectOnSharePage(token: string): Promise<void> {
    await this.expectUrl(`/share/${token}`);
    await this.expectVisible(this.shareContainer);
  }

  /**
   * Verify verification page is displayed
   */
  async expectOnVerifyPage(): Promise<void> {
    await this.expectUrl(/\/verify/);
    await this.expectVisible(this.verificationContainer);
  }

  /**
   * Verify certificate is valid/verified
   */
  async expectCertificateVerified(): Promise<void> {
    await this.expectVisible(this.verificationBadge);
  }

  /**
   * Verify verification succeeded
   */
  async expectVerificationSuccess(): Promise<void> {
    await this.expectVisible(this.verificationSuccess);
  }

  /**
   * Verify verification failed
   */
  async expectVerificationFailure(): Promise<void> {
    await this.expectVisible(this.verificationFailure);
  }

  /**
   * Verify not found page is displayed
   */
  async expectNotFound(): Promise<void> {
    await this.expectVisible(this.notFoundMessage);
  }

  /**
   * Verify access denied page is displayed
   */
  async expectAccessDenied(): Promise<void> {
    await this.expectVisible(this.accessDeniedMessage);
  }

  /**
   * Verify document can be downloaded
   */
  async expectDownloadAvailable(): Promise<void> {
    await this.expectVisible(this.downloadButton);
    await this.expectEnabled(this.downloadButton);
  }

  /**
   * Verify QR code is displayed
   */
  async expectQrCodeVisible(): Promise<void> {
    await this.expectVisible(this.qrCode);
  }

  /**
   * Get certificate holder name text
   */
  async getHolderName(): Promise<string> {
    return (await this.holderName.textContent()) ?? '';
  }

  /**
   * Get certificate issue date text
   */
  async getIssueDate(): Promise<string> {
    return (await this.issueDate.textContent()) ?? '';
  }
}
