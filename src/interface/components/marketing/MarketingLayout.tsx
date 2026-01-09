import { MarketingHeader } from './Header';
import { MarketingFooter } from './Footer';
import { getActiveThemeConfig, type ThemeConfig } from '@/lib/config';
import { headers } from 'next/headers';

export interface MarketingLayoutProps {
  children: React.ReactNode;
}

// Helper to generate CSS variables from the theme config
const generateThemeVariables = (config: ThemeConfig) => {
  const variables = {
    '--color-primary': config.colors.primary,
    '--color-primary-foreground': config.colors['primary-foreground'],
    '--color-secondary': config.colors.secondary,
    '--color-secondary-foreground': config.colors['secondary-foreground'],
    '--color-brand': config.colors.brand,
    '--color-brand-gold': config.colors['brand-gold'],
  };
  return Object.entries(variables).map(([key, value]) => `${key}: ${value};`).join('\n');
};

export async function MarketingLayout({ children }: MarketingLayoutProps) {
  const headersList = headers();
  const hostname = headersList.get('host') || '';

  const themeConfig = await getActiveThemeConfig(hostname);
  const themeVariables = generateThemeVariables(themeConfig);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `:root { ${themeVariables} }` }} />
      <div className="min-h-screen flex flex-col bg-white">
        <MarketingHeader />
        <main className="flex-1">{children}</main>
        <MarketingFooter />
      </div>
    </>
  );
}

