// src/app/(marketing)/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  ArrowRight,
  Check,
  GraduationCap,
  Users,
  School,
} from 'lucide-react';
import { Button } from '@/interface/components/ui';
import { JsonLd } from '@/interface/components/seo';
import {
  generateOrganizationSchema,
  generateWebSiteSchema,
  generateProductSchema,
} from '@/lib/seo/schemas';
// cn import removed - not used

// Reusable components from the old file, adapted for i18n
function EmailSignupForm({ variant: _variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const t = useTranslations('HomePage');
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsLoading(true);
    // In a real app, you'd likely call an API here.
    // For now, we'll just redirect to a demo request page.
    router.push(`/contact?type=demo&email=${email}`);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('emailPlaceholder')}
          className="flex-1 h-12 px-4 rounded-md text-base border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          required
        />
        <Button type="submit" size="lg" disabled={isLoading}>
          {isLoading ? 'Processing...' : t('signUp')}
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </form>
  );
}

export default function HomePageV2() {
  const t = useTranslations('HomePage');
  
  const personas = [
    {
      icon: School,
      title: t('personaUniversitiesTitle'),
      description: t('personaUniversitiesDescription'),
      features: [t('personaUniversitiesFeature1'), t('personaUniversitiesFeature2'), t('personaUniversitiesFeature3'), t('personaUniversitiesFeature4')],
      href: '/solutions/for-universities'
    },
    {
      icon: GraduationCap,
      title: t('personaStudentsTitle'),
      description: t('personaStudentsDescription'),
      features: [t('personaStudentsFeature1'), t('personaStudentsFeature2'), t('personaStudentsFeature3'), t('personaStudentsFeature4')],
      href: '/solutions/for-students'
    },
    {
      icon: Users,
      title: t('personaSponsorsTitle'),
      description: t('personaSponsorsDescription'),
      features: [t('personaSponsorsFeature1'), t('personaSponsorsFeature2'), t('personaSponsorsFeature3'), t('personaSponsorsFeature4')],
      href: '/solutions/for-sponsors'
    },
  ];

  return (
    <>
      <JsonLd data={[generateOrganizationSchema(), generateWebSiteSchema(), generateProductSchema()]} />

      {/* Hero Section */}
      <section className="py-24 text-center bg-gray-50">
        <div className="max-w-4xl mx-auto px-4">
          <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">{t('earlyAccess')}</p>
          <h1 className="text-5xl font-bold tracking-tight mt-4 mb-6">{t('heroTitle')}</h1>
          <p className="text-lg text-gray-600 mb-10">{t('heroSubtitle')}</p>
          <div className="flex justify-center">
            <EmailSignupForm />
          </div>
        </div>
      </section>

      {/* Personas Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold">{t('toolsForEveryone')}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {personas.map((persona) => (
              <Link href={persona.href} key={persona.title} passHref>
                <div className="group bg-white p-8 rounded-lg shadow-md hover:shadow-xl transition-shadow cursor-pointer h-full flex flex-col">
                  <persona.icon className="w-12 h-12 text-blue-600 mb-4" />
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{persona.title}</h3>
                  <p className="text-gray-600 mb-4 flex-grow">{persona.description}</p>
                  <ul className="space-y-2">
                    {persona.features.map(feature => (
                      <li key={feature} className="flex items-start text-sm text-gray-500">
                        <Check className="w-4 h-4 text-green-500 mr-2 flex-shrink-0 mt-1" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 bg-blue-600 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-4">{t('finalCtaTitle')}</h2>
          <p className="text-lg text-blue-100 mb-8">{t('finalCtaSubtitle')}</p>
          <Link href="/contact?type=demo" passHref>
            <Button size="lg" variant="outline" className="bg-white text-blue-600 hover:bg-gray-100">{t('signUpFree')}</Button>
          </Link>
          <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm text-blue-200">
            <span className="flex items-center gap-2">{t('benefit1')}</span>
            <span className="flex items-center gap-2">{t('benefit2')}</span>
            <span className="flex items-center gap-2">{t('benefit3')}</span>
          </div>
        </div>
      </section>
    </>
  );
}