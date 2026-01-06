/**
 * Branding Placement Service
 *
 * Stateless domain service for determining logo placement rules based on context.
 */

import type { BrandingContext } from '../value-objects/branding-context'
import { BrandingContextType } from '../value-objects/branding-context'
import type { PlacementLocation } from '../value-objects/placement-rule'
import { PlacementRule } from '../value-objects/placement-rule'
import { LogoVariant } from '../value-objects/logo-spec'

export class BrandingPlacementService {
  /**
   * Get placement rule for a specific context and location
   */
  getPlacementRule(context: BrandingContext, location: PlacementLocation): PlacementRule {
    const defaultRules = this.getDefaultPlacementRules()
    const contextRules = defaultRules.get(context.value) ?? []

    // Find matching rule for location
    const matchingRule = contextRules.find((rule) => rule.location === location)

    if (matchingRule) {
      return matchingRule
    }

    // Fallback to default rule
    return this.getDefaultRule(context, location)
  }

  /**
   * Determine logo variant based on context and background
   */
  determineLogoVariant(context: BrandingContext, background: 'light' | 'dark'): LogoVariant {
    // Auth pages typically have dark backgrounds
    if (context.value === BrandingContextType.AUTH) {
      return LogoVariant.INVERTED
    }

    // Dashboard sidebar might have different backgrounds
    if (context.value === BrandingContextType.DASHBOARD) {
      return background === 'dark' ? LogoVariant.INVERTED : LogoVariant.DEFAULT
    }

    // Default to normal variant for light backgrounds
    return background === 'dark' ? LogoVariant.INVERTED : LogoVariant.DEFAULT
  }

  /**
   * Get default placement rules for all contexts
   */
  getDefaultPlacementRules(): Map<BrandingContextType, PlacementRule[]> {
    const rules = new Map<BrandingContextType, PlacementRule[]>()

    // Marketing context rules
    rules.set(BrandingContextType.MARKETING, [
      PlacementRule.fromTrusted({
        context: BrandingContextType.MARKETING,
        location: 'header',
        size: { width: 32, height: 32 },
        variant: LogoVariant.DEFAULT,
        showText: true,
      }),
      PlacementRule.fromTrusted({
        context: BrandingContextType.MARKETING,
        location: 'footer',
        size: { width: 32, height: 32 },
        variant: LogoVariant.DEFAULT,
        showText: true,
      }),
    ])

    // Auth context rules
    rules.set(BrandingContextType.AUTH, [
      PlacementRule.fromTrusted({
        context: BrandingContextType.AUTH,
        location: 'header',
        size: { width: 40, height: 40 },
        variant: LogoVariant.INVERTED,
        showText: true,
      }),
    ])

    // Dashboard context rules
    rules.set(BrandingContextType.DASHBOARD, [
      PlacementRule.fromTrusted({
        context: BrandingContextType.DASHBOARD,
        location: 'sidebar',
        size: { width: 32, height: 32 },
        variant: LogoVariant.DEFAULT,
        showText: true,
      }),
    ])

    // Onboarding context rules
    rules.set(BrandingContextType.ONBOARDING, [
      PlacementRule.fromTrusted({
        context: BrandingContextType.ONBOARDING,
        location: 'header',
        size: { width: 32, height: 32 },
        variant: LogoVariant.DEFAULT,
        showText: true,
      }),
    ])

    // Public context rules
    rules.set(BrandingContextType.PUBLIC, [
      PlacementRule.fromTrusted({
        context: BrandingContextType.PUBLIC,
        location: 'header',
        size: { width: 32, height: 32 },
        variant: LogoVariant.DEFAULT,
        showText: true,
      }),
    ])

    // Error context rules
    rules.set(BrandingContextType.ERROR, [
      PlacementRule.fromTrusted({
        context: BrandingContextType.ERROR,
        location: 'header',
        size: { width: 32, height: 32 },
        variant: LogoVariant.DEFAULT,
        showText: true,
      }),
    ])

    return rules
  }

  /**
   * Get default rule when no specific rule is found
   */
  private getDefaultRule(context: BrandingContext, location: PlacementLocation): PlacementRule {
    return PlacementRule.fromTrusted({
      context: context.value,
      location,
      size: { width: 32, height: 32 },
      variant: LogoVariant.DEFAULT,
      showText: true,
    })
  }
}

