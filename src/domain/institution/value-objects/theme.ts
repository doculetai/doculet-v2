// src/domain/institution/value-objects/theme.ts

import { z } from 'zod';

const ThemeColorsSchema = z.object({
  primary: z.string(),
  'primary-foreground': z.string(),
  secondary: z.string(),
  'secondary-foreground': z.string(),
  brand: z.string(),
  'brand-gold': z.string(),
  // Add any other core colors that should be themeable
});

type ThemeColors = z.infer<typeof ThemeColorsSchema>;

const ThemePropsSchema = z.object({
  brandName: z.string().min(1, "Brand name cannot be empty"),
  logoUrl: z.string().refine(
    (val) => {
      // Accept absolute URLs or relative paths starting with /
      if (val.startsWith('/')) return true;
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: "Invalid logo URL - must be a valid URL or relative path starting with /" }
  ),
  countryCode: z.string().min(2).max(2), // e.g., 'NG', 'US', 'GH'
  currency: z.object({
    code: z.string().min(3).max(3), // e.g., 'NGN', 'USD', 'GHS'
    symbol: z.string().min(1).max(3), // e.g., '₦', '$', 'GH₵'
  }),
  identityMethods: z.array(z.string()), // e.g., ['BVN', 'NIN'], ['SSN']
  colors: ThemeColorsSchema,
});

type ThemeProps = z.infer<typeof ThemePropsSchema>;

export class Theme {
  private readonly _props: ThemeProps;

  get brandName(): string { return this._props.brandName; }
  get logoUrl(): string { return this._props.logoUrl; }
  get countryCode(): string { return this._props.countryCode; }
  get currency(): { code: string; symbol: string } { return this._props.currency; }
  get identityMethods(): string[] { return this._props.identityMethods; }
  get colors(): ThemeColors { return this._props.colors; }

  private constructor(props: ThemeProps) {
    this._props = props;
  }

  public static create(props: ThemeProps): Theme {
    ThemePropsSchema.parse(props); // Validate props
    return new Theme(props);
  }

  public static createDefault(): Theme {
    return Theme.create({
      brandName: "VerificationPlatform",
      logoUrl: "/logo.svg",
      countryCode: "US",
      currency: { code: "USD", symbol: "$" },
      identityMethods: [],
      colors: {
        primary: "#000000",
        'primary-foreground': "#ffffff",
        secondary: "#f0f0f0",
        'secondary-foreground': "#333333",
        brand: "#000000",
        'brand-gold': "#FFD700",
      },
    });
  }

  equals(other: Theme): boolean {
    return JSON.stringify(this._props) === JSON.stringify(other._props);
  }

  // You can add methods here to update specific theme properties if needed,
  // returning a new Theme instance (Value Objects are immutable).
}
