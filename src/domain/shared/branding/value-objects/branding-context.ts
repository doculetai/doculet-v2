/**
 * Branding Context Value Object
 *
 * Represents the context where branding is applied (marketing, auth, dashboard, etc.)
 */

export enum BrandingContextType {
  MARKETING = 'marketing',
  AUTH = 'auth',
  DASHBOARD = 'dashboard',
  PUBLIC = 'public',
  ONBOARDING = 'onboarding',
  ERROR = 'error',
}

export class BrandingContext {
  private readonly _value: BrandingContextType

  private constructor(value: BrandingContextType) {
    this._value = value
  }

  get value(): BrandingContextType {
    return this._value
  }

  /**
   * Create from explicit context
   */
  static create(context: BrandingContextType): BrandingContext {
    return new BrandingContext(context)
  }

  /**
   * Detect context from route pathname
   */
  static fromRoute(pathname: string): BrandingContext {
    if (pathname.startsWith('/dashboard') || pathname.startsWith('/student') || pathname.startsWith('/sponsor') || pathname.startsWith('/university') || pathname.startsWith('/admin')) {
      return new BrandingContext(BrandingContextType.DASHBOARD)
    }
    if (pathname.startsWith('/login') || pathname.startsWith('/signup') || pathname.startsWith('/forgot-password') || pathname.startsWith('/magic-link')) {
      return new BrandingContext(BrandingContextType.AUTH)
    }
    if (pathname.startsWith('/onboarding')) {
      return new BrandingContext(BrandingContextType.ONBOARDING)
    }
    if (pathname.startsWith('/maintenance') || pathname.startsWith('/account-suspended')) {
      return new BrandingContext(BrandingContextType.ERROR)
    }
    if (pathname.startsWith('/verify') || pathname.startsWith('/credential') || pathname.startsWith('/attest') || pathname.startsWith('/packet')) {
      return new BrandingContext(BrandingContextType.PUBLIC)
    }
    // Default to marketing for all other routes
    return new BrandingContext(BrandingContextType.MARKETING)
  }

  /**
   * Detect context from layout type
   */
  static fromLayout(layoutType: 'marketing' | 'auth' | 'dashboard' | 'public' | 'onboarding' | 'error'): BrandingContext {
    const contextMap: Record<string, BrandingContextType> = {
      marketing: BrandingContextType.MARKETING,
      auth: BrandingContextType.AUTH,
      dashboard: BrandingContextType.DASHBOARD,
      public: BrandingContextType.PUBLIC,
      onboarding: BrandingContextType.ONBOARDING,
      error: BrandingContextType.ERROR,
    }
    return new BrandingContext(contextMap[layoutType] ?? BrandingContextType.MARKETING)
  }

  /**
   * Auto-detect context (tries layout first, then route)
   */
  static detect(layoutType?: string, pathname?: string): BrandingContext {
    if (layoutType) {
      // Type assertion needed because layoutType comes from Next.js layout metadata
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return BrandingContext.fromLayout(layoutType as any)
    }
    if (pathname) {
      return BrandingContext.fromRoute(pathname)
    }
    return new BrandingContext(BrandingContextType.MARKETING)
  }

  equals(other: BrandingContext): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}

