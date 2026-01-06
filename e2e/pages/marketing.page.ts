import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';

/**
 * Marketing Pages Page Object
 *
 * Handles interactions with public marketing pages:
 * - Home page (/)
 * - About page (/about)
 * - Pricing page (/pricing)
 * - Contact page (/contact)
 */
export class MarketingPage extends BasePage {
  // ============================================
  // Locators - Navigation
  // ============================================

  /** Main navigation container */
  get navigation(): Locator {
    return this.page.getByRole('navigation').first();
  }

  /** Logo link */
  get logo(): Locator {
    return this.page.getByRole('link', { name: /doculet|home|logo/i }).first();
  }

  /** About link in navigation */
  get aboutLink(): Locator {
    return this.navigation.getByRole('link', { name: /about/i });
  }

  /** Pricing link in navigation */
  get pricingLink(): Locator {
    return this.navigation.getByRole('link', { name: /pricing/i });
  }

  /** Contact link in navigation */
  get contactLink(): Locator {
    return this.navigation.getByRole('link', { name: /contact/i });
  }

  /** Login button/link */
  get loginLink(): Locator {
    return this.page.getByRole('link', { name: /log ?in|sign ?in/i });
  }

  /** Sign up / Get started button */
  get signupLink(): Locator {
    return this.page.getByRole('link', { name: /sign ?up|get ?started|register/i });
  }

  // ============================================
  // Locators - Home Page
  // ============================================

  /** Hero section */
  get heroSection(): Locator {
    return this.page.locator('[data-testid="hero-section"]').or(
      this.page.locator('section').filter({ hasText: /document|certificate|verify/i }).first()
    );
  }

  /** Hero headline */
  get heroHeadline(): Locator {
    return this.heroSection.getByRole('heading', { level: 1 });
  }

  /** CTA button in hero */
  get heroCta(): Locator {
    return this.heroSection.getByRole('link', { name: /get ?started|sign ?up|try/i }).first();
  }

  /** Features section */
  get featuresSection(): Locator {
    return this.page.locator('[data-testid="features-section"]').or(
      this.page.locator('section').filter({ hasText: /features|capabilities/i }).first()
    );
  }

  // ============================================
  // Locators - About Page
  // ============================================

  /** About page main heading */
  get aboutHeading(): Locator {
    return this.page.getByRole('heading', { name: /about/i, level: 1 });
  }

  /** Team section */
  get teamSection(): Locator {
    return this.page.locator('[data-testid="team-section"]').or(
      this.page.locator('section').filter({ hasText: /team|people|founder/i }).first()
    );
  }

  /** Mission statement */
  get missionStatement(): Locator {
    return this.page.locator('[data-testid="mission"]').or(
      this.page.getByText(/mission|vision|purpose/i).first()
    );
  }

  // ============================================
  // Locators - Pricing Page
  // ============================================

  /** Pricing page main heading */
  get pricingHeading(): Locator {
    return this.page.getByRole('heading', { name: /pricing|plans/i, level: 1 });
  }

  /** Pricing cards/plans */
  get pricingCards(): Locator {
    return this.page.locator('[data-testid="pricing-card"]').or(
      this.page.locator('[class*="pricing"]').or(
        this.page.locator('article').filter({ hasText: /\$|\/month|free/i })
      )
    );
  }

  /** Free plan card */
  get freePlanCard(): Locator {
    return this.pricingCards.filter({ hasText: /free|starter/i }).first();
  }

  /** Pro/Premium plan card */
  get proPlanCard(): Locator {
    return this.pricingCards.filter({ hasText: /pro|premium|professional/i }).first();
  }

  /** Enterprise plan card */
  get enterprisePlanCard(): Locator {
    return this.pricingCards.filter({ hasText: /enterprise|business|team/i }).first();
  }

  // ============================================
  // Locators - Contact Page
  // ============================================

  /** Contact page main heading */
  get contactHeading(): Locator {
    return this.page.getByRole('heading', { name: /contact/i, level: 1 });
  }

  /** Contact form */
  get contactForm(): Locator {
    return this.page.locator('form').filter({ has: this.page.getByLabel(/email|message/i) });
  }

  /** Name input in contact form */
  get nameInput(): Locator {
    return this.contactForm.getByLabel(/name/i);
  }

  /** Email input in contact form */
  get emailInput(): Locator {
    return this.contactForm.getByLabel(/email/i);
  }

  /** Message textarea in contact form */
  get messageInput(): Locator {
    return this.contactForm.getByLabel(/message|question|inquiry/i);
  }

  /** Submit button in contact form */
  get submitButton(): Locator {
    return this.contactForm.getByRole('button', { name: /send|submit|contact/i });
  }

  // ============================================
  // Locators - Footer
  // ============================================

  /** Footer container */
  get footer(): Locator {
    return this.page.locator('footer');
  }

  /** Footer links */
  get footerLinks(): Locator {
    return this.footer.getByRole('link');
  }

  /** Privacy policy link */
  get privacyLink(): Locator {
    return this.footer.getByRole('link', { name: /privacy/i });
  }

  /** Terms of service link */
  get termsLink(): Locator {
    return this.footer.getByRole('link', { name: /terms/i });
  }

  // ============================================
  // Navigation Methods
  // ============================================

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to home page
   */
  async goToHome(): Promise<void> {
    await this.goto('/');
  }

  /**
   * Navigate to about page
   */
  async goToAbout(): Promise<void> {
    await this.goto('/about');
  }

  /**
   * Navigate to pricing page
   */
  async goToPricing(): Promise<void> {
    await this.goto('/pricing');
  }

  /**
   * Navigate to contact page
   */
  async goToContact(): Promise<void> {
    await this.goto('/contact');
  }

  /**
   * Navigate to login page
   */
  async goToLogin(): Promise<void> {
    await this.loginLink.click();
    await this.waitForUrl('/login');
  }

  /**
   * Navigate to signup page
   */
  async goToSignup(): Promise<void> {
    await this.signupLink.click();
    await this.waitForUrl('/signup');
  }

  /**
   * Click logo to go home
   */
  async clickLogo(): Promise<void> {
    await this.logo.click();
    await this.waitForUrl('/');
  }

  // ============================================
  // Interaction Methods
  // ============================================

  /**
   * Fill and submit contact form
   */
  async submitContactForm(data: {
    name: string;
    email: string;
    message: string;
  }): Promise<void> {
    await this.nameInput.fill(data.name);
    await this.emailInput.fill(data.email);
    await this.messageInput.fill(data.message);
    await this.submitButton.click();
  }

  /**
   * Get number of pricing plans
   */
  async getPricingPlanCount(): Promise<number> {
    return this.pricingCards.count();
  }

  /**
   * Check if mobile navigation is visible (hamburger menu)
   */
  async isMobileNavVisible(): Promise<boolean> {
    const hamburger = this.page.getByRole('button', { name: /menu|toggle/i });
    return hamburger.isVisible();
  }

  /**
   * Open mobile navigation menu
   */
  async openMobileNav(): Promise<void> {
    const hamburger = this.page.getByRole('button', { name: /menu|toggle/i });
    if (await hamburger.isVisible()) {
      await hamburger.click();
    }
  }

  // ============================================
  // Assertion Methods
  // ============================================

  /**
   * Verify home page is displayed
   */
  async expectOnHomePage(): Promise<void> {
    await this.expectUrl('/');
    await this.expectVisible(this.heroSection);
  }

  /**
   * Verify about page is displayed
   */
  async expectOnAboutPage(): Promise<void> {
    await this.expectUrl('/about');
    await this.expectVisible(this.aboutHeading);
  }

  /**
   * Verify pricing page is displayed
   */
  async expectOnPricingPage(): Promise<void> {
    await this.expectUrl('/pricing');
    await this.expectVisible(this.pricingHeading);
  }

  /**
   * Verify contact page is displayed
   */
  async expectOnContactPage(): Promise<void> {
    await this.expectUrl('/contact');
    await this.expectVisible(this.contactHeading);
  }

  /**
   * Verify main navigation is visible
   */
  async expectNavigationVisible(): Promise<void> {
    await this.expectVisible(this.navigation);
    await this.expectVisible(this.logo);
  }

  /**
   * Verify footer is visible
   */
  async expectFooterVisible(): Promise<void> {
    await this.expectVisible(this.footer);
  }
}
